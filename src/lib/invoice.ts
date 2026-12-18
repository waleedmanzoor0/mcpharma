export type LineItem = { id: string; product: string; quantity: number; unitPrice: number; vatRate: number; batchNo?: string; expDate?: string };

export const lineTotal = (i: LineItem) => i.quantity * i.unitPrice;

export function invoiceTotals(items: LineItem[]) {
  const net = items.reduce((s, i) => s + lineTotal(i), 0);
  const vat = items.reduce((s, i) => s + lineTotal(i) * (i.vatRate / 100), 0);
  const gross = net + vat;
  return { net, vat, gross, netToPay: gross };
}

export const gbp = (n: number) =>
  new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP" }).format(n || 0);

export type StatementInvoice = { docType: string; number: string; date: string; shipName: string; total: number };

/** Invoices for one customer in one month ("YYYY-MM"), oldest first, with their sum. */
export function monthlyStatement<T extends StatementInvoice>(docs: T[], customer: string, month: string) {
  const who = customer.trim().toLowerCase();
  const rows = docs
    .filter((d) => d.docType === "invoice" && d.shipName.trim().toLowerCase() === who && d.date.startsWith(month + "-"))
    .sort((a, b) => a.date.localeCompare(b.date) || a.number.localeCompare(b.number));
  return { rows, total: rows.reduce((s, d) => s + d.total, 0) };
}
