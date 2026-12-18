REVOKE ALL ON public.products, public.customers, public.documents FROM anon, authenticated;
GRANT ALL ON public.products, public.customers, public.documents TO service_role;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;
DROP POLICY "Anyone can remove products" ON public.products;
DROP POLICY "Anyone can edit products" ON public.products;
DROP POLICY "Anyone can add products" ON public.products;
DROP POLICY "Anyone can view products" ON public.products;
DROP POLICY "Anyone can remove customers" ON public.customers;
DROP POLICY "Anyone can edit customers" ON public.customers;
DROP POLICY "Anyone can add customers" ON public.customers;
DROP POLICY "Anyone can view customers" ON public.customers;
DROP POLICY "Anyone can remove documents" ON public.documents;
DROP POLICY "Anyone can edit documents" ON public.documents;
DROP POLICY "Anyone can add documents" ON public.documents;
DROP POLICY "Anyone can view documents" ON public.documents;
CREATE TABLE public.workspace_gate_attempts (attempt_key text PRIMARY KEY, window_start timestamptz NOT NULL DEFAULT now(), attempts integer NOT NULL DEFAULT 1);
GRANT ALL ON public.workspace_gate_attempts TO service_role;
ALTER TABLE public.workspace_gate_attempts ENABLE ROW LEVEL SECURITY;
CREATE FUNCTION public.consume_workspace_attempt(key text) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE count_now integer;
BEGIN
  INSERT INTO public.workspace_gate_attempts AS a (attempt_key) VALUES (key)
  ON CONFLICT (attempt_key) DO UPDATE SET
    attempts = CASE WHEN a.window_start < now() - interval '15 minutes' THEN 1 ELSE a.attempts + 1 END,
    window_start = CASE WHEN a.window_start < now() - interval '15 minutes' THEN now() ELSE a.window_start END
  RETURNING attempts INTO count_now;
  RETURN count_now <= 10;
END;
$$;
REVOKE ALL ON FUNCTION public.consume_workspace_attempt(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.consume_workspace_attempt(text) TO service_role;