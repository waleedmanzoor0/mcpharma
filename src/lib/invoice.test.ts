import { describe, it, expect } from "vitest";
import { invoiceTotals } from "./invoice";

describe("invoiceTotals", () => {
  it("applies 20% VAT on top of ex-VAT total", () => {
    const t = invoiceTotals([
      { id: "a", product: "X", quantity: 2, unitPrice: 50, vatRate: 20 },
      { id: "b", product: "Y", quantity: 1, unitPrice: 100, vatRate: 20 },
    ]);
    expect(t.net).toBe(200);
    expect(t.vat).toBe(40);
    expect(t.gross).toBe(240);
    expect(t.netToPay).toBe(240);
  });
});
