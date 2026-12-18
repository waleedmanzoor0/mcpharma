import { describe, expect, it } from "vitest";
import { monthlyStatement } from "./invoice";

const docs = [
  { docType: "invoice", number: "INV-0002", date: "2026-10-15", shipName: "Acme Pharmacy", total: 120.5 },
  { docType: "invoice", number: "INV-0001", date: "2026-10-03", shipName: "acme pharmacy ", total: 79.5 },
  { docType: "invoice", number: "INV-0003", date: "2026-11-01", shipName: "Acme Pharmacy", total: 999 },
  { docType: "delivery", number: "DN-0001", date: "2026-10-04", shipName: "Acme Pharmacy", total: 0 },
  { docType: "invoice", number: "INV-0004", date: "2026-10-09", shipName: "Other Ltd", total: 50 },
];

describe("monthlyStatement", () => {
  it("includes only that customer's invoices in that month, oldest first", () => {
    expect(monthlyStatement(docs, "Acme Pharmacy", "2026-10").rows.map((r) => r.number)).toEqual(["INV-0001", "INV-0002"]);
  });
  it("totals the month's invoices", () => {
    expect(monthlyStatement(docs, "Acme Pharmacy", "2026-10").total).toBe(200);
  });
});
