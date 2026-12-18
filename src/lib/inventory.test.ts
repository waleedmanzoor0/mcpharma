import { describe, expect, it } from "vitest";
import { adjustmentSchema, inventoryCsv, stockAfter } from "./inventory";

describe("Inventory quantities", () => {
  it("adds newly received quantity to stock", () => { expect(stockAfter(10, "received", 25)).toBe(35); });
  it("deducts a delivered quantity from stock", () => { expect(stockAfter(35, "delivered", 12)).toBe(23); });
  it("rejects delivering more than is in stock", () => { expect(() => stockAfter(3, "delivered", 4)).toThrow("Not enough stock"); });
  it("allows delivering the remaining stock", () => { expect(stockAfter(3, "delivered", 3)).toBe(0); });
  it.each([0, -1, 1.5])("rejects an invalid quantity %s", quantity => { expect(() => stockAfter(10, "received", quantity)).toThrow(); });
  it("validates adjustment quantities on the server boundary", () => {
    const input = { productId: "11111111-1111-4111-8111-111111111111", direction: "received", quantity: 4, reference: "", requestId: "22222222-2222-4222-8222-222222222222" };
    expect(adjustmentSchema.safeParse(input).success).toBe(true);
    expect(adjustmentSchema.safeParse({ ...input, quantity: -4 }).success).toBe(false);
  });
  it("exports product quantities and expiry dates without private references", () => {
    const csv = inventoryCsv([{ id: "test", name: 'Product "A"', batchNo: "B123", expDate: "2027-05-31", quantity: 23 }]);
    expect(csv).toContain('"Product ""A""","B123","31/05/2027","23"');
    expect(csv).not.toContain("test");
  });
  it("neutralises spreadsheet formulas in product data", () => {
    expect(inventoryCsv([{ id: "x", name: "=1+1", batchNo: "", expDate: "", quantity: 0 }])).toContain('"\'=1+1"');
  });
});