ALTER TABLE public.products ADD COLUMN stock_quantity integer NOT NULL DEFAULT 0;
ALTER TABLE public.products ADD CONSTRAINT products_stock_nonnegative CHECK (stock_quantity >= 0);
CREATE TABLE public.stock_movements (
  id uuid PRIMARY KEY,
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE RESTRICT,
  direction text NOT NULL CHECK (direction IN ('received', 'delivered')),
  quantity integer NOT NULL CHECK (quantity > 0),
  balance_after integer NOT NULL CHECK (balance_after >= 0),
  reference text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.stock_movements TO service_role;
REVOKE ALL ON public.stock_movements FROM anon, authenticated;
ALTER TABLE public.stock_movements ENABLE ROW LEVEL SECURITY;
CREATE INDEX stock_movements_product_date ON public.stock_movements(product_id, created_at DESC);
CREATE FUNCTION public.adjust_inventory(p_product_id uuid, p_direction text, p_quantity integer, p_reference text, p_request_id uuid)
RETURNS integer LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
DECLARE current_stock integer; next_stock bigint; existing public.stock_movements%ROWTYPE;
BEGIN
  IF p_direction IS NULL OR p_direction NOT IN ('received','delivered') OR p_quantity IS NULL OR p_quantity <= 0 OR p_quantity > 1000000000 OR p_request_id IS NULL OR length(coalesce(p_reference,'')) > 200 THEN
    RAISE EXCEPTION 'Invalid stock adjustment';
  END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended(p_request_id::text, 0));
  SELECT * INTO existing FROM public.stock_movements WHERE id = p_request_id;
  IF FOUND THEN
    IF existing.product_id <> p_product_id OR existing.direction <> p_direction OR existing.quantity <> p_quantity OR existing.reference <> coalesce(p_reference,'') THEN RAISE EXCEPTION 'Adjustment reference already used'; END IF;
    RETURN existing.balance_after;
  END IF;
  SELECT stock_quantity INTO current_stock FROM public.products WHERE id = p_product_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Product not found'; END IF;
  next_stock := current_stock::bigint + CASE WHEN p_direction = 'received' THEN p_quantity ELSE -p_quantity END;
  IF next_stock < 0 THEN RAISE EXCEPTION 'Insufficient stock'; END IF;
  IF next_stock > 1000000000 THEN RAISE EXCEPTION 'Stock limit exceeded'; END IF;
  UPDATE public.products SET stock_quantity = next_stock WHERE id = p_product_id;
  INSERT INTO public.stock_movements (id, product_id, direction, quantity, balance_after, reference) VALUES (p_request_id, p_product_id, p_direction, p_quantity, next_stock, coalesce(p_reference,''));
  RETURN next_stock::integer;
END;
$$;
REVOKE ALL ON FUNCTION public.adjust_inventory(uuid,text,integer,text,uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.adjust_inventory(uuid,text,integer,text,uuid) TO service_role;