import { z } from "zod";

export type StockProduct = { id: string; name: string; batchNo: string; expDate: string; quantity: number };
export const adjustmentSchema = z.object({
  productId: z.string().uuid(),
  direction: z.enum(["received", "delivered"]),
  quantity: z.number().int().positive().max(1_000_000_000),
  reference: z.string().trim().max(200),
  requestId: z.string().uuid(),
});

export function stockAfter(current: number, direction: "received" | "delivered", quantity: number) {
  if (!Number.isInteger(quantity) || quantity <= 0) throw new Error("Enter a positive whole quantity.");
  const result = current + (direction === "received" ? quantity : -quantity);
  if (result < 0) throw new Error("Not enough stock for this delivery.");
  if (result > 1_000_000_000) throw new Error("Stock limit exceeded.");
  return result;
}

export const expiryLabel = (date: string) => date ? date.split("-").reverse().join("/") : "—";
export function inventoryCsv(products: StockProduct[]) {
  const cell = (value: string | number) => {
    const text = String(value);
    const safe = /^[=+\-@\t\r\n]/.test(text) ? `'${text}` : text;
    return `"${safe.replace(/"/g, '""')}"`;
  };
  return "\uFEFF" + [["Product", "Batch No.", "Expiry date", "Quantity in stock"], ...products.map(p => [p.name, p.batchNo, expiryLabel(p.expDate), p.quantity])].map(row => row.map(cell).join(",")).join("\r\n");
}