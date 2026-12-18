import { createServerFn } from "@tanstack/react-start";
import { requireWorkspace } from "./gate.functions";
import { adjustmentSchema, type StockProduct } from "./inventory";

export const listInventory = createServerFn({ method: "GET" }).middleware([requireWorkspace]).handler(async ({ context }) => {
  const { data, error } = await context.workspaceDb.from("products").select("id,name,batch_no,expiry_date,stock_quantity").order("name");
  if (error) throw new Error("Could not load inventory. Please try again.");
  return (data ?? []).map(p => ({ id: p.id, name: p.name, batchNo: p.batch_no ?? "", expDate: p.expiry_date ?? "", quantity: p.stock_quantity })) as StockProduct[];
});

export const adjustInventory = createServerFn({ method: "POST" }).middleware([requireWorkspace])
  .inputValidator((input: unknown) => adjustmentSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { data: balance, error } = await context.workspaceDb.rpc("adjust_inventory", {
      p_product_id: data.productId, p_direction: data.direction, p_quantity: data.quantity,
      p_reference: data.reference, p_request_id: data.requestId,
    });
    if (error) return { ok: false as const, message: error.message.includes("Insufficient stock") ? "Not enough stock for this delivery." : "Could not update stock. Please try again." };
    return { ok: true as const, quantity: balance };
  });