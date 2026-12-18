import { createFileRoute, redirect } from "@tanstack/react-router";
import { getGateStatus, getWorkspaceDetails } from "@/lib/gate.functions";
import { useRef, useState } from "react";
import { Check, Download, Loader2, Printer, Receipt, Save, Search, Trash2, Truck } from "lucide-react";
import { deleteCustomer, deleteDocument, listCustomers, listDocuments, saveCustomer, saveDocument, type SavedDoc } from "@/lib/records.functions";
import { useQueryClient, useSuspenseQuery, queryOptions } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { downloadElementAsPdf } from "@/lib/pdf";
import { addProduct, deleteProduct, listProducts, updateProduct } from "@/lib/products.functions";
import logoUrl from "@/assets/logo.jpg";
import { DocumentWorkspace } from "@/components/document-workspace";
import { DeliveryReceipt } from "@/components/delivery-receipt";
import { InventoryControl, inventoryQuery } from "@/components/inventory-control";
import { Button } from "@/components/ui/button";
import { gbp, invoiceTotals, monthlyStatement, lineTotal, type LineItem } from "@/lib/invoice";

export const Route = createFileRoute("/")({
  beforeLoad: async () => { if (!(await getGateStatus()).unlocked) throw redirect({ to: "/unlock" }); },
  head: () => ({
    meta: [
      { title: "Invoice & Delivery Note Generator — MC Pharmaceutical Wholesale" },
      { name: "description", content: "Add products once, then create an invoice or a delivery note for MC Pharmaceutical Wholesale Ltd." },
      { property: "og:title", content: "Invoice & Delivery Note Generator — MC Pharmaceutical Wholesale" },
      { property: "og:description", content: "Add products once, then create an invoice or a delivery note for MC Pharmaceutical Wholesale Ltd." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(productsQuery),
      context.queryClient.ensureQueryData(customersQuery),
      context.queryClient.ensureQueryData(documentsQuery),
      context.queryClient.ensureQueryData(workspaceDetailsQuery),
      context.queryClient.ensureQueryData(inventoryQuery),
    ]),
  component: Index,
});

const productsQuery = queryOptions({
  queryKey: ["products"],
  queryFn: () => listProducts(),
});

const customersQuery = queryOptions({ queryKey: ["customers"], queryFn: () => listCustomers() });
const documentsQuery = queryOptions({ queryKey: ["documents"], queryFn: () => listDocuments() });
const workspaceDetailsQuery = queryOptions({ queryKey: ["workspace-details"], queryFn: () => getWorkspaceDetails() });
type Panel = "products" | "customers" | "history" | "statement" | "delivery-receipt" | "inventory" | null;
const ukDate = (d?: string) => (d ? d.split("-").reverse().join("/") : "");

const newItem = (): LineItem => ({ id: crypto.randomUUID(), product: "", quantity: 1, unitPrice: 0, vatRate: 20, batchNo: "", expDate: "" });
const today = () => new Date().toISOString().slice(0, 10);
const field = "w-full bg-transparent rounded px-1 py-1 outline-none hover:bg-muted focus:bg-muted focus:ring-1 focus:ring-ring print:hover:bg-transparent";

function Index() {
  const { data: details } = useSuspenseQuery(workspaceDetailsQuery);
  const { data: deliveryCustomers } = useSuspenseQuery(customersQuery);
  const [mode, setMode] = useState<"invoice" | "delivery">("invoice");
  const isInvoice = mode === "invoice";
  const [invNumber, setInvNumber] = useState("INV-0001");
  const [dnNumber, setDnNumber] = useState("DN-0001");
  const number = isInvoice ? invNumber : dnNumber;
  const setNumber = isInvoice ? setInvNumber : setDnNumber;
  const [date, setDate] = useState(today);
  const [shipName, setShipName] = useState("");
  const [shipAddress, setShipAddress] = useState("");
  const [busy, setBusy] = useState(false);
  const [panel, setPanel] = useState<Panel>(null);
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved">("idle");
  const queryClient = useQueryClient();
  const saveDocFn = useServerFn(saveDocument);
  const saveDoc = async () => {
    if (!number.trim()) return;
    setSaveState("saving");
    const res = await saveDocFn({ data: { docType: mode, number, date, shipName, shipAddress, items, total: isInvoice ? t.netToPay : 0 } });
    await queryClient.invalidateQueries({ queryKey: ["documents"] });
    setSaveState(res.ok ? "saved" : "idle");
    if (res.ok) setTimeout(() => setSaveState("idle"), 2000);
  };
  const openDoc = (d: SavedDoc) => {
    setMode(d.docType);
    (d.docType === "invoice" ? setInvNumber : setDnNumber)(d.number);
    setDate(d.date || today());
    setShipName(d.shipName);
    setShipAddress(d.shipAddress);
    setItems(d.items.length ? d.items.map((i) => ({ ...newItem(), ...i })) : [newItem()]);
    setPanel(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const startNew = () => {
    setShipName("");
    setShipAddress("");
    setDate(today());
    setItems([newItem()]);
  };
  const printDoc = async () => {
    await saveDoc();
    window.print();
  };
  const ref = useRef<HTMLElement>(null);
  const downloadPdf = async () => {
    if (!ref.current) return;
    setBusy(true);
    try { await saveDoc(); await downloadElementAsPdf(ref.current, isInvoice ? `Invoice-${number || "draft"}.pdf` : `DeliveryNote-${number || "draft"}.pdf`); } finally { setBusy(false); }
  };
  const [items, setItems] = useState<LineItem[]>([newItem()]);
  const t = invoiceTotals(items);

  const update = (id: string, patch: Partial<LineItem>) =>
    setItems((xs) => xs.map((x) => (x.id === id ? { ...x, ...patch } : x)));

  return (
    <DocumentWorkspace section={panel} onSection={setPanel} mode={mode} onMode={setMode}
      number={number} customer={shipName} lines={items.length} total={gbp(t.netToPay)}
      busy={busy} saveState={saveState} onSave={saveDoc} onPrint={printDoc} onDownload={downloadPdf}
      onNew={startNew} onAdd={() => setItems((x) => [...x, newItem()])}>
      <ProductManager show={panel === "products"} />
      {panel === "inventory" && <InventoryControl />}
      {panel === "customers" && <PanelCard><CustomerManager /></PanelCard>}
      {panel === "history" && <PanelCard><HistoryPanel onOpen={openDoc} /></PanelCard>}
      {panel === "statement" && <PanelCard><StatementPanel /></PanelCard>}
      {panel === "delivery-receipt" && <DeliveryReceipt companyAddress={`${details.address}\n${details.city}`} customers={deliveryCustomers} />}

      <article key={mode} ref={ref} className={(panel ? "hidden print:block " : "") + "invoice-document animate-doc-in relative mx-auto max-w-4xl bg-card text-card-foreground rounded-2xl shadow-paper border border-border overflow-hidden overflow-x-auto print:shadow-none print:border-0 print:rounded-none"}>
        <div className="h-2 bg-brand-gradient" />
        <div className="p-5 sm:p-10">
        <header className="flex items-start justify-between gap-6 pb-6 border-b border-border">
          <div className="flex items-center gap-4">
            <img src={logoUrl} alt="MCPW Ltd logo" className="h-14 sm:h-24 w-auto object-contain" />
            <div>
              <h1 className="text-base sm:text-xl font-extrabold tracking-tight text-ink">MC Pharmaceutical Wholesale Ltd.</h1>
              <p className="mt-1 text-xs sm:text-sm text-muted-foreground leading-relaxed">{details.address}<br />{details.city}</p>
            </div>
          </div>
          <div className="text-right">
            <h2 className="text-xl sm:text-4xl font-extrabold uppercase tracking-tight text-primary leading-none">{isInvoice ? "Invoice" : "Delivery Note"}</h2>
            {!isInvoice && <p className="mt-2 text-[10px] sm:text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">Goods dispatched</p>}
          </div>
        </header>

        <section className="mt-6 grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-border p-4">
          <div className="flex items-center justify-between gap-2 mb-2">
            <h3 className="text-[11px] font-bold uppercase tracking-[0.18em] text-muted-foreground">{isInvoice ? "Bill / Ship To" : "Deliver To"}</h3>
            <CustomerPicker name={shipName} address={shipAddress} onPick={(c) => { setShipName(c.name); setShipAddress(c.address); }} />
          </div>
          <input
            aria-label="Ship to name"
            className={field + " font-bold text-base"}
            placeholder="Customer name"
            value={shipName}
            onChange={(e) => setShipName(e.target.value)}
          />
          <textarea
            aria-label="Ship to address"
            rows={4}
            className={field + " resize-none text-sm text-muted-foreground"}
            placeholder="Address line 1&#10;Address line 2&#10;Town, Postcode"
            value={shipAddress}
            onChange={(e) => setShipAddress(e.target.value)}
          />
          </div>
          <dl className="rounded-xl bg-muted p-4 grid grid-cols-[auto_1fr] content-start items-center gap-x-4 gap-y-2 text-sm">
            <dt className="text-[11px] font-bold uppercase tracking-[0.18em] text-muted-foreground">{isInvoice ? "Invoice No." : "Note No."}</dt>
            <dd><input className={field + " text-right font-bold"} value={number} onChange={(e) => setNumber(e.target.value)} /></dd>
            <dt className="text-[11px] font-bold uppercase tracking-[0.18em] text-muted-foreground">{isInvoice ? "Invoice Date" : "Delivery Date"}</dt>
            <dd><input type="date" className={field + " text-right"} value={date} onChange={(e) => setDate(e.target.value)} /></dd>
            {isInvoice && (<>
              <dt className="text-[11px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Amount Due</dt>
              <dd className="text-right text-lg font-extrabold text-secondary tabular-nums px-1">{gbp(t.netToPay)}</dd>
            </>)}
          </dl>
        </section>

        <table className="invoice-products mt-8 w-full table-fixed text-sm">
          {isInvoice ? (
          <colgroup>
            <col className="w-[29%] sm:w-[37%] print:w-[32%]" /><col className="w-[12%] sm:w-[10%]" /><col className="w-[14%] sm:w-[14%]" />
            <col className="w-[9%]" /><col className="w-[11%]" /><col className="w-[14%] sm:w-[12%]" />
            <col className="w-[8%] sm:w-[5%] print:w-[10%]" /><col className="w-[3%] sm:w-[2%] print:hidden" data-html2canvas-ignore />
          </colgroup>
          ) : (
          <colgroup>
            <col className="w-[54%] sm:w-[63%]" /><col className="w-[13%] sm:w-[11%]" /><col className="w-[15%] sm:w-[14%]" />
            <col className="w-[14%] sm:w-[10%]" /><col className="w-[4%] sm:w-[2%] print:hidden" data-html2canvas-ignore />
          </colgroup>
          )}
          <thead>
            <tr className="bg-ink text-ink-foreground text-left text-[10px] sm:text-[11px] tracking-normal sm:tracking-wide print:tracking-normal uppercase">
              <th className="px-1 sm:px-2 py-2 align-bottom font-semibold rounded-l-lg">Product</th>
              <th className="px-1 sm:px-2 py-2 align-bottom font-semibold"><span className="sm:hidden">Batch</span><span className="hidden sm:inline">Batch No.</span></th>
              <th className="px-1 sm:px-2 py-2 align-bottom font-semibold"><span className="sm:hidden">Exp.</span><span className="hidden sm:inline">Exp Date</span></th>
              <th className="px-1 sm:px-2 py-2 align-bottom font-semibold text-right"><span className="sm:hidden">Qty</span><span className="hidden sm:inline">Quantity</span></th>
              {isInvoice && (<>
              <th className="px-1 sm:px-2 py-2 align-bottom font-semibold text-right"><span className="sm:hidden">Price</span><span className="hidden sm:inline">Unit Price<br />(ex VAT)</span></th>
              <th className="px-1 sm:px-2 py-2 align-bottom font-semibold text-right"><span className="sm:hidden">Total</span><span className="hidden sm:inline">Total<br />(ex VAT)</span></th>
              <th className="px-1 sm:px-2 py-2 align-bottom font-semibold text-right print:px-1">VAT%</th>
               </>)}
              <th className="print:hidden" data-html2canvas-ignore />
            </tr>
          </thead>
          <tbody>
            {items.map((i) => (
              <tr key={i.id} className="border-b border-border even:bg-muted/60">
                <td className="p-1">
                  <ProductSelect value={i.product} onChange={(name, p) => update(i.id, p ? { product: name, batchNo: p.batchNo, expDate: p.expDate } : { product: name })} />
                </td>
                <td className="px-1 sm:px-2 py-1 align-middle break-words">{i.batchNo || <span className="text-muted-foreground">—</span>}</td>
                <td className="px-1 sm:px-2 py-1 align-middle tabular-nums break-words">{ukDate(i.expDate) || <span className="text-muted-foreground">—</span>}</td>
                <td className="p-1"><input type="number" min={0} className={field + " text-right"} value={i.quantity} onChange={(e) => update(i.id, { quantity: Number(e.target.value) })} /></td>
                {isInvoice && (<>
                <td className="p-1"><input type="number" min={0} step="0.01" className={field + " text-right"} value={i.unitPrice} onChange={(e) => update(i.id, { unitPrice: Number(e.target.value) })} /></td>
                <td className="p-1 sm:p-2 text-right tabular-nums text-[13px] sm:text-sm">{gbp(lineTotal(i))}</td>
                <td className="p-1"><input type="number" min={0} className={field + " text-right"} value={i.vatRate} onChange={(e) => update(i.id, { vatRate: Number(e.target.value) })} /></td>
                </>)}
                <td className="text-center print:hidden" data-html2canvas-ignore>
                  <button aria-label="Remove product" onClick={() => setItems((xs) => xs.filter((x) => x.id !== i.id))} className="text-muted-foreground hover:text-destructive">×</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {isInvoice && (
        <footer className="mt-10 flex flex-col-reverse gap-8 sm:flex-row sm:items-end sm:justify-between print:flex-row print:items-end">
          <div className="rounded-xl border-l-4 border-secondary bg-accent text-accent-foreground p-4 text-sm">
            <h3 className="text-[11px] font-bold uppercase tracking-[0.18em] mb-2">Payment Details</h3>
            <p>Account Name: <strong>{details.accountName}</strong></p>
            <p>Account Number: <strong>{details.accountNumber}</strong></p>
            <p>Sort Code: <strong>{details.sortCode}</strong></p>
          </div>
          <dl className="w-72 text-sm">
            <Row label="Total (ex VAT)" value={gbp(t.net)} />
            <Row label="VAT (20%)" value={gbp(t.vat)} />
            <Row label="Total inc VAT" value={gbp(t.gross)} />
            <div className="mt-3 flex items-center justify-between rounded-xl bg-ink text-ink-foreground px-4 py-3 text-base font-bold">
              <dt className="text-xs uppercase tracking-[0.18em]">Net to Pay</dt><dd className="text-xl tabular-nums">{gbp(t.netToPay)}</dd>
            </div>
          </dl>
        </footer>
        )}
        <p className="mt-10 border-t border-border pt-4 text-center text-xs text-muted-foreground">
          Thank you for your business · MC Pharmaceutical Wholesale Ltd. · Nottingham
        </p>
        </div>
      </article>
    </DocumentWorkspace>
  );
}

function ProductSelect({ value, onChange }: { value: string; onChange: (v: string, p?: { batchNo: string; expDate: string }) => void }) {
  const { data: products } = useSuspenseQuery(productsQuery);
  const known = products.some((p) => p.name === value);
  return (
    <>
      <select
        aria-label="Select product"
        className={field + " print:hidden"}
        value={value}
        onChange={(e) => {
          const p = products.find((x) => x.name === e.target.value);
          onChange(e.target.value, p ? { batchNo: p.batchNo, expDate: p.expDate } : undefined);
        }}
      >
        <option value="">Select a product…</option>
        {!known && value && <option value={value}>{value}</option>}
        {products.map((p) => (
          <option key={p.id} value={p.name}>{p.name}</option>
        ))}
      </select>
      <span className="hidden print:block px-1 py-1 whitespace-pre-wrap">{value}</span>
    </>
  );
}

function PanelCard({ children }: { children: React.ReactNode }) {
  return (
    <div className="workspace-panel animate-doc-in print:hidden" data-html2canvas-ignore>
      {children}
    </div>
  );
}

function CustomerPicker({ name, address, onPick }: { name: string; address: string; onPick: (c: { name: string; address: string }) => void }) {
  const { data: customers } = useSuspenseQuery(customersQuery);
  const queryClient = useQueryClient();
  const saveFn = useServerFn(saveCustomer);
  const [saved, setSaved] = useState(false);
  const existing = customers.find((c) => c.name === name.trim());
  const canSave = name.trim() && (!existing || existing.address !== address);
  return (
    <div className="flex items-center gap-1 print:hidden" data-html2canvas-ignore>
      {customers.length > 0 && (
        <select
          aria-label="Choose saved customer"
          className="max-w-44 rounded-md border border-input bg-card px-2 py-1 text-xs"
          value=""
          onChange={(e) => { const c = customers.find((x) => x.id === e.target.value); if (c) onPick(c); }}
        >
          <option value="">Choose customer…</option>
          {customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      )}
      {canSave && (
        <button
          type="button"
          onClick={async () => {
            const res = await saveFn({ data: { name, address } });
            if (res.ok) { await queryClient.invalidateQueries({ queryKey: ["customers"] }); setSaved(true); setTimeout(() => setSaved(false), 2000); }
          }}
          className="inline-flex items-center gap-1 rounded-md border border-input bg-card px-2 py-1 text-xs font-medium hover:bg-muted"
        >
          <Save className="h-3 w-3" />{existing ? "Update customer" : "Save customer"}
        </button>
      )}
      {saved && <span className="text-xs text-secondary inline-flex items-center gap-1"><Check className="h-3 w-3" />Saved</span>}
    </div>
  );
}

function CustomerManager() {
  const { data: customers } = useSuspenseQuery(customersQuery);
  const queryClient = useQueryClient();
  const saveFn = useServerFn(saveCustomer);
  const removeFn = useServerFn(deleteCustomer);
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [pending, setPending] = useState(false);
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["customers"] });
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || pending) return;
    setPending(true);
    try {
      const res = await saveFn({ data: { name, address } });
      if (res.ok) { setName(""); setAddress(""); await refresh(); }
    } finally { setPending(false); }
  };
  return (
    <>
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-base font-semibold">Customer directory</h3>
        <span className="text-xs text-muted-foreground">{customers.length} saved</span>
      </div>
      <form onSubmit={submit} className="grid gap-2 sm:grid-cols-[1fr_1.4fr_auto]">
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Customer name"
          className="rounded-md border border-input bg-card px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-ring" />
        <textarea value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Address" rows={2}
          className="resize-none rounded-md border border-input bg-card px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-ring" />
        <Button variant="ghost" type="submit" disabled={pending} className="self-start rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:opacity-60">
          {pending ? "Saving…" : "Save"}
        </Button>
      </form>
      {customers.length > 0 ? (
        <ul className="mt-3 divide-y divide-border text-sm">
          {customers.map((c) => (
            <li key={c.id} className="flex items-start justify-between gap-3 py-2">
              <div>
                <p className="font-semibold">{c.name}</p>
                <p className="whitespace-pre-line text-muted-foreground">{c.address}</p>
              </div>
              <Button variant="ghost" aria-label={`Remove ${c.name}`} onClick={async () => { await removeFn({ data: { id: c.id } }); await refresh(); }}
                className="text-muted-foreground hover:text-destructive"><Trash2 className="h-4 w-4" /></Button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-sm text-muted-foreground">No saved customers yet.</p>
      )}
    </>
  );
}

function HistoryPanel({ onOpen }: { onOpen: (d: SavedDoc) => void }) {
  const { data: docs } = useSuspenseQuery(documentsQuery);
  const queryClient = useQueryClient();
  const removeFn = useServerFn(deleteDocument);
  const [q, setQ] = useState("");
  const [type, setType] = useState<"all" | "invoice" | "delivery">("all");
  const needle = q.trim().toLowerCase();
  const shown = docs.filter((d) =>
    (type === "all" || d.docType === type) &&
    (!needle || [d.number, d.shipName, d.shipAddress, ...d.items.map((i) => i.product)].some((v) => v?.toLowerCase().includes(needle))),
  );
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <h3 className="text-sm font-semibold">Document history</h3>
        <div className="flex flex-wrap items-center gap-2">
          <label className="relative w-full sm:w-auto">
            <Search className="pointer-events-none absolute left-2 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search number, customer, product"
              className="w-full sm:w-64 rounded-md border border-input bg-card py-2 pl-8 pr-3 text-sm outline-none focus:ring-1 focus:ring-ring" />
          </label>
          <select aria-label="Filter by type" value={type} onChange={(e) => setType(e.target.value as typeof type)}
            className="rounded-md border border-input bg-card px-2 py-2 text-sm">
            <option value="all">All</option>
            <option value="invoice">Invoices</option>
            <option value="delivery">Delivery notes</option>
          </select>
        </div>
      </div>
      {shown.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          {docs.length === 0 ? "No saved documents yet." : "No documents match your search."}
        </p>
      ) : (
        <ul className="divide-y divide-border text-sm">
          {shown.map((d) => (
            <li key={d.id} className="flex items-center gap-3 py-2">
              <span className={"flex h-8 w-8 shrink-0 items-center justify-center rounded-lg " + (d.docType === "invoice" ? "bg-primary/10 text-primary" : "bg-secondary/15 text-secondary")}>
                {d.docType === "invoice" ? <Receipt className="h-4 w-4" /> : <Truck className="h-4 w-4" />}
              </span>
              <Button variant="ghost" onClick={() => onOpen(d)} className="min-w-0 flex-1 text-left hover:opacity-80">
                <p className="font-semibold">{d.number} <span className="font-normal text-muted-foreground">· {d.shipName || "No customer"}</span></p>
                <p className="text-xs text-muted-foreground">
                  {ukDate(d.date)} · {d.items.length} {d.items.length === 1 ? "line" : "lines"}{d.docType === "invoice" && <> · {gbp(d.total)}</>}
                </p>
              </Button>
              <Button variant="ghost" onClick={() => onOpen(d)} className="rounded-md border border-input px-3 py-1 text-xs font-medium hover:bg-muted">Open</Button>
              <Button variant="ghost" aria-label={`Delete ${d.number}`}
                onClick={async () => { if (!confirm(`Delete ${d.number} from history?`)) return; await removeFn({ data: { id: d.id } }); await queryClient.invalidateQueries({ queryKey: ["documents"] }); }}
                className="text-muted-foreground hover:text-destructive"><Trash2 className="h-4 w-4" /></Button>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function ProductManager({ show }: { show: boolean }) {
  if (!show) return null;
  return (
    <div className="workspace-panel animate-doc-in print:hidden" data-html2canvas-ignore>
      <Inner />
    </div>
  );
}

function Inner() {
  const { data: products } = useSuspenseQuery(productsQuery);
  const [name, setName] = useState("");
  const [batchNo, setBatchNo] = useState("");
  const [expDate, setExpDate] = useState("");
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  const queryClient = useQueryClient();
  const refresh = () => Promise.all([queryClient.invalidateQueries({ queryKey: ["products"] }), queryClient.invalidateQueries({ queryKey: ["inventory"] })]);
  const addFn = useServerFn(addProduct);
  const updateFn = useServerFn(updateProduct);
  const removeFn = useServerFn(deleteProduct);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || pending) return;
    setPending(true);
    setMessage("");
    try {
      const res = await addFn({ data: { name, batchNo, expDate } });
      if (res.ok) {
        setName("");
        setBatchNo("");
        setExpDate("");
        await refresh();
      } else if (res.reason === "duplicate") {
        setMessage("That product is already in the list.");
      } else {
        setMessage("Could not save that product. Please try again.");
      }
    } finally {
      setPending(false);
    }
  };

  const saveDetails = async (id: string, name: string, batchNo: string, expDate: string) => {
    const res = await updateFn({ data: { id, name, batchNo, expDate } });
    setMessage(res.ok ? "" : res.reason === "duplicate" ? "That product name is already in the list." : "Could not save that change. Please try again.");
    await refresh();
    return res.ok;
  };

  const remove = async (id: string) => {
    await removeFn({ data: { id } });
    await refresh();
  };

  return (
    <>
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-base font-semibold">Product catalogue</h3>
        <span className="text-xs text-muted-foreground">{products.length} saved</span>
      </div>
      <form onSubmit={submit} className="flex flex-wrap gap-2">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Product name"
          className="flex-1 min-w-48 rounded-md border border-input bg-card px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-ring"
        />
        <input
          value={batchNo}
          onChange={(e) => setBatchNo(e.target.value)}
          placeholder="Batch No."
          className="w-36 rounded-md border border-input bg-card px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-ring"
        />
        <input
          type="date"
          value={expDate}
          onChange={(e) => setExpDate(e.target.value)}
          aria-label="Expiry date"
          className="w-40 rounded-md border border-input bg-card px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-ring"
        />
        <Button variant="ghost" type="submit" disabled={pending} className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:opacity-60">
          {pending ? "Saving…" : "Save"}
        </Button>
      </form>
      {message && <p className="mt-1 text-xs text-muted-foreground">{message}</p>}
      {products.length > 0 ? (
        <div className="mt-5 overflow-x-auto"><table className="w-full min-w-[580px] text-sm">
          <thead>
            <tr className="text-left text-muted-foreground">
              <th className="py-1 font-medium">Product</th>
              <th className="py-1 font-medium w-40">Batch No.</th>
              <th className="py-1 font-medium w-44">Exp Date</th>
              <th className="py-1 w-8" />
            </tr>
          </thead>
          <tbody>
            {products.map((p) => (
              <ProductRow key={p.id} product={p} onSave={saveDetails} onRemove={remove} />
            ))}
          </tbody>
        </table></div>
      ) : (
        <p className="mt-3 text-sm text-muted-foreground">
          No saved products yet.
        </p>
      )}
    </>
  );
}

function ProductRow({
  product,
  onSave,
  onRemove,
}: {
  product: { id: string; name: string; batchNo: string; expDate: string };
  onSave: (id: string, name: string, batchNo: string, expDate: string) => Promise<boolean>;
  onRemove: (id: string) => void;
}) {
  const [name, setName] = useState(product.name);
  const [batchNo, setBatchNo] = useState(product.batchNo);
  const [expDate, setExpDate] = useState(product.expDate);
  const save = async (nextName: string, nextBatch: string, nextExp: string) => {
    const ok = await onSave(product.id, nextName, nextBatch, nextExp);
    if (!ok) setName(product.name);
  };
  return (
    <tr className="border-t border-border">
      <td className="py-1 pr-2">
        <input
          aria-label={`Product name for ${product.name}`}
          value={name}
          onChange={(e) => setName(e.target.value)}
          onBlur={() => { if (name !== product.name) void save(name, batchNo, expDate); }}
          className={field}
        />
      </td>
      <td className="py-1 pr-2">
        <input
          aria-label={`Batch number for ${product.name}`}
          value={batchNo}
          onChange={(e) => setBatchNo(e.target.value)}
          onBlur={() => { if (batchNo !== product.batchNo) void save(name, batchNo, expDate); }}
          className={field}
        />
      </td>
      <td className="py-1 pr-2">
        <input
          type="date"
          aria-label={`Expiry date for ${product.name}`}
          value={expDate}
          onChange={(e) => setExpDate(e.target.value)}
          onBlur={() => { if (expDate !== product.expDate) void save(name, batchNo, expDate); }}
          className={field}
        />
      </td>
      <td className="py-1 text-center">
        <Button variant="ghost" size="icon" title={`Remove ${product.name}`} aria-label={`Remove ${product.name}`} onClick={() => onRemove(product.id)} className="text-muted-foreground hover:text-destructive"><Trash2 className="h-4 w-4" /></Button>
      </td>
    </tr>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between border-b border-border px-3 py-2">
      <dt>{label}</dt><dd className="tabular-nums">{value}</dd>
    </div>
  );
}

function StatementPanel() {
  const { data: details } = useSuspenseQuery(workspaceDetailsQuery);
  const { data: docs } = useSuspenseQuery(documentsQuery);
  const { data: customers } = useSuspenseQuery(customersQuery);
  const names = Array.from(new Set([
    ...customers.map((c) => c.name),
    ...docs.filter((d) => d.docType === "invoice" && d.shipName.trim()).map((d) => d.shipName.trim()),
  ])).sort((a, b) => a.localeCompare(b));
  const [customer, setCustomer] = useState(names[0] ?? "");
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [busy, setBusy] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const { rows, total } = monthlyStatement(docs, customer, month);
  const address = customers.find((c) => c.name === customer)?.address ?? rows[0]?.shipAddress ?? "";
  const monthLabel = month ? new Date(month + "-01T00:00:00").toLocaleDateString("en-GB", { month: "long", year: "numeric" }) : "";
  const download = async () => {
    if (!ref.current) return;
    setBusy(true);
    try { await downloadElementAsPdf(ref.current, `Statement-${customer.replace(/[^\w-]+/g, "_")}-${month}.pdf`); } finally { setBusy(false); }
  };
  // Print only the statement: copy it with the page's styles into a blank window.
  const printStatement = () => {
    if (!ref.current) return;
    const w = window.open("", "_blank", "width=900,height=1000");
    if (!w) return;
    const styles = Array.from(document.querySelectorAll('link[rel="stylesheet"], style')).map((n) => n.outerHTML).join("");
    w.document.write(`<!doctype html><html><head><title>Statement ${customer} ${month}</title>${styles}<style>@page{size:A4;margin:8mm}body{background:#fff;-webkit-print-color-adjust:exact;print-color-adjust:exact}</style></head><body>${ref.current.outerHTML}</body></html>`);
    w.document.close();
    const go = () => { w.focus(); w.print(); w.close(); };
    if (w.document.readyState === "complete") setTimeout(go, 400); else w.onload = () => setTimeout(go, 200);
  };
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <h3 className="text-sm font-semibold">Monthly customer statement</h3>
        <div className="flex flex-wrap items-center gap-2">
          <select aria-label="Statement customer" value={customer} onChange={(e) => setCustomer(e.target.value)}
            className="max-w-56 rounded-md border border-input bg-card px-2 py-2 text-sm">
            {names.length === 0 && <option value="">No customers yet</option>}
            {names.map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
          <input aria-label="Statement month" type="month" value={month} onChange={(e) => setMonth(e.target.value)}
            className="rounded-md border border-input bg-card px-2 py-2 text-sm" />
          <Button variant="ghost" onClick={printStatement} disabled={!customer} className="inline-flex items-center gap-1 rounded-md border border-input bg-card px-3 py-2 text-sm font-medium hover:bg-muted disabled:opacity-60">
            <Printer className="h-4 w-4" />Print
          </Button>
          <Button variant="ghost" onClick={download} disabled={busy || !customer} className="inline-flex items-center gap-1 rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:opacity-60">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}Download PDF
          </Button>
        </div>
      </div>
      <div className="overflow-x-auto">
        <div ref={ref} className="mx-auto min-w-[560px] bg-card p-6 text-sm text-foreground">
          <header className="flex items-start justify-between gap-4 border-b-2 border-primary pb-4">
            <div className="flex items-center gap-3">
              <img src={logoUrl} alt="MCPW Ltd logo" className="h-14 w-auto object-contain" />
              <div>
                <p className="font-extrabold">MC Pharmaceutical Wholesale Ltd.</p>
                <p className="text-xs text-muted-foreground">{details.address}, {details.city}</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-lg font-extrabold uppercase tracking-wide text-primary">Statement</p>
              <p className="text-xs text-muted-foreground">{monthLabel}</p>
            </div>
          </header>
          <section className="my-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Statement for</p>
            <p className="font-semibold">{customer || "—"}</p>
            {address && <p className="whitespace-pre-line text-muted-foreground">{address}</p>}
          </section>
          <table className="w-full border-collapse">
            <thead>
              <tr className="bg-ink text-left text-xs uppercase tracking-wide text-ink-foreground">
                <th className="p-2">Invoice date</th>
                <th className="p-2">Invoice number</th>
                <th className="p-2 text-right">Net Amount (Inc. VAT)</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr><td colSpan={3} className="p-3 text-center text-muted-foreground">No invoices for this customer in {monthLabel}.</td></tr>
              ) : rows.map((d) => (
                <tr key={d.id} className="border-b border-border even:bg-muted/40">
                  <td className="p-2">{ukDate(d.date)}</td>
                  <td className="p-2">{d.number}</td>
                  <td className="p-2 text-right tabular-nums">{gbp(d.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <footer className="mt-6 flex items-end justify-between gap-6">
            <div className="rounded-xl border-l-4 border-secondary bg-accent text-accent-foreground p-4 text-sm">
              <h3 className="text-[11px] font-bold uppercase tracking-[0.18em] mb-2">Payment Details</h3>
              <p>Account Name: <strong>{details.accountName}</strong></p>
              <p>Account Number: <strong>{details.accountNumber}</strong></p>
              <p>Sort Code: <strong>{details.sortCode}</strong></p>
            </div>
            <div className="flex min-w-60 items-center justify-between gap-6 rounded-md bg-primary px-4 py-2 font-bold text-primary-foreground">
              <span>Total for {monthLabel}</span><span className="tabular-nums">{gbp(total)}</span>
            </div>
          </footer>
        </div>
      </div>
    </>
  );
}
