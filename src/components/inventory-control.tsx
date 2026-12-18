import { useEffect, useState } from "react";
import { queryOptions, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowDownToLine, Download, Loader2, Package, Search, Truck, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { adjustInventory, listInventory } from "@/lib/inventory.functions";
import { adjustmentSchema, expiryLabel, stockAfter, type StockProduct } from "@/lib/inventory";
import { downloadStockCsv, prepareStockPdf } from "@/lib/inventory-download";

export const inventoryQuery = queryOptions({ queryKey: ["inventory"], queryFn: () => listInventory() });
const inputClass = "w-full rounded-md border border-input bg-card px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring";

export function InventoryControl() {
  const { data: products } = useSuspenseQuery(inventoryQuery);
  const queryClient = useQueryClient();
  const adjust = useServerFn(adjustInventory);
  const [search, setSearch] = useState("");
  const [selection, setSelection] = useState<{ product: StockProduct; direction: "received" | "delivered" } | null>(null);
  const [quantity, setQuantity] = useState("");
  const [reference, setReference] = useState("");
  const [requestId, setRequestId] = useState("");
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [pdf, setPdf] = useState<Awaited<ReturnType<typeof prepareStockPdf>> | null>(null);
  const [pdfError, setPdfError] = useState(false);
  useEffect(() => {
    let cancelled = false; setPdf(null); setPdfError(false);
    prepareStockPdf(products).then(result => { if (!cancelled) setPdf(result); }).catch(() => { if (!cancelled) setPdfError(true); });
    return () => { cancelled = true; };
  }, [products]);
  const open = (product: StockProduct, direction: "received" | "delivered") => {
    setSelection({ product, direction }); setQuantity(""); setReference(""); setError(""); setMessage(""); setRequestId(crypto.randomUUID());
  };
  const submit = async (event: React.FormEvent) => {
    event.preventDefault(); if (!selection || pending) return;
    const parsed = adjustmentSchema.safeParse({ productId: selection.product.id, direction: selection.direction, quantity: Number(quantity), reference, requestId });
    if (!parsed.success) { setError("Enter a positive whole quantity and a reference of up to 200 characters."); return; }
    try { stockAfter(selection.product.quantity, selection.direction, parsed.data.quantity); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "Invalid quantity."); return; }
    setPending(true); setError("");
    try {
      const result = await adjust({ data: parsed.data });
      if (!result.ok) { setError(result.message); return; }
      setMessage(`${selection.product.name}: ${result.quantity} in stock.`); setSelection(null);
      await queryClient.invalidateQueries({ queryKey: ["inventory"] });
    } catch { setError("Could not update stock. Please try again."); }
    finally { setPending(false); }
  };
  const shown = products.filter(p => `${p.name} ${p.batchNo}`.toLowerCase().includes(search.trim().toLowerCase()));
  return <section className="animate-doc-in print:hidden" data-html2canvas-ignore>
    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-5">
      <div className="flex items-center gap-3"><Package className="h-6 w-6 text-workspace-brand" /><div><h2 className="font-semibold">Stock overview</h2><p className="mt-1 text-xs text-muted-foreground">{products.length} products · {products.reduce((sum, p) => sum + p.quantity, 0).toLocaleString("en-GB")} units in stock</p></div></div>
      <div className="flex flex-wrap gap-2"><Button variant="outline" disabled={!products.length} onClick={() => downloadStockCsv(products)}><Download />Download CSV</Button><Button className="workspace-primary" disabled={!pdf || !products.length} onClick={() => pdf?.save("MC-Pharma-Stock-List.pdf")}><Download />{pdf || pdfError ? "Download PDF" : "Preparing PDF…"}</Button></div>
    </div>
    {pdfError && <p role="alert" className="mt-3 text-sm text-destructive">Could not prepare PDF. You can still download the CSV.</p>}
    {message && <p role="status" className="mt-4 text-sm text-workspace-brand">{message}</p>}
    {selection && <form onSubmit={submit} className="my-5 rounded-md border border-border bg-card p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3"><div className="min-w-0"><h3 className="font-semibold">{selection.direction === "received" ? "Receive stock" : "Record delivery"}</h3><p className="mt-1 break-words text-sm text-muted-foreground">{selection.product.name} · {selection.product.quantity} in stock</p></div><Button variant="ghost" size="icon" aria-label="Cancel adjustment" disabled={pending} onClick={() => setSelection(null)}><X /></Button></div>
      <div className="mt-4 grid gap-4 sm:grid-cols-[140px_1fr]"><label className="text-xs font-medium">Quantity<input autoFocus aria-label="Stock adjustment quantity" type="number" min="1" max="1000000000" step="1" required value={quantity} disabled={pending} onChange={e => { setQuantity(e.target.value); setRequestId(crypto.randomUUID()); }} className={inputClass + " mt-2"} /></label><label className="text-xs font-medium">Reference (optional)<input aria-label="Stock adjustment reference" placeholder={selection.direction === "received" ? "Supplier / goods-in reference" : "Customer / order number"} maxLength={200} value={reference} disabled={pending} onChange={e => { setReference(e.target.value); setRequestId(crypto.randomUUID()); }} className={inputClass + " mt-2"} /></label></div>
      {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
      <div className="mt-4 flex justify-end"><Button type="submit" disabled={pending} className="workspace-primary">{pending ? <Loader2 className="animate-spin" /> : selection.direction === "received" ? <ArrowDownToLine /> : <Truck />}{pending ? "Saving…" : selection.direction === "received" ? "Add stock" : "Deduct stock"}</Button></div>
    </form>}
    <label className="relative my-5 block max-w-md"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><input aria-label="Search inventory" placeholder="Search product or batch" value={search} onChange={e => setSearch(e.target.value)} className={inputClass + " pl-9"} /></label>
    {!products.length ? <p className="py-8 text-sm text-muted-foreground">No saved products yet.</p> : !shown.length ? <p className="py-8 text-sm text-muted-foreground">No matching products.</p> : <div className="overflow-x-auto"><table className="w-full min-w-[600px] text-sm"><thead><tr className="border-b border-border text-left text-xs text-muted-foreground"><th className="py-3 pr-4 font-medium">Product</th><th className="px-2 font-medium">Batch No.</th><th className="px-2 font-medium">Expiry date</th><th className="px-2 text-right font-medium">In stock</th><th className="py-3 pl-4 text-right font-medium">Adjust stock</th></tr></thead><tbody>{shown.map(product => <tr key={product.id} className="border-b border-border"><td className="max-w-72 py-4 pr-4 font-medium">{product.name}</td><td className="px-2 text-muted-foreground">{product.batchNo || "—"}</td><td className="whitespace-nowrap px-2 tabular-nums">{expiryLabel(product.expDate)}</td><td className={"px-2 text-right font-semibold tabular-nums " + (product.quantity === 0 ? "text-muted-foreground" : "text-workspace-brand")}>{product.quantity.toLocaleString("en-GB")}</td><td className="py-3 pl-4"><div className="flex justify-end gap-1"><Button variant="outline" size="icon" title={`Receive stock: ${product.name}`} aria-label={`Receive stock: ${product.name}`} disabled={pending} onClick={() => open(product, "received")}><ArrowDownToLine /></Button><Button variant="outline" size="icon" title={`Record delivery: ${product.name}`} aria-label={`Record delivery: ${product.name}`} disabled={pending} onClick={() => open(product, "delivered")}><Truck /></Button></div></td></tr>)}</tbody></table></div>}
  </section>;
}