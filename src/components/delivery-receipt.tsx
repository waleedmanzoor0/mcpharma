import { useRef, useState } from "react";
import { Download, Loader2, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ReceiverSignature } from "@/components/receiver-signature";
import { downloadElementAsPdf } from "@/lib/pdf";
import logoUrl from "@/assets/logo.jpg";
import type { Customer } from "@/lib/records.functions";

const inputClass = "mt-2 w-full rounded-md border border-input bg-card px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring";

export function DeliveryReceipt({ companyAddress, customers = [] }: { companyAddress: string; customers?: Customer[] }) {
  const [customerId, setCustomerId] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [address, setAddress] = useState("");
  const [date, setDate] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  });
  const [time, setTime] = useState(() => new Date().toTimeString().slice(0, 5));
  const [receiver, setReceiver] = useState("");
  const [boxes, setBoxes] = useState("");
  const [signature, setSignature] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const documentRef = useRef<HTMLElement>(null);
  const download = async () => {
    if (!documentRef.current) return;
    setBusy(true); setError("");
    try { await downloadElementAsPdf(documentRef.current, `Delivery-Note-${date || "draft"}.pdf`); }
    catch { setError("Could not download the delivery note. Please try again."); }
    finally { setBusy(false); }
  };
  return <div className="delivery-receipt-section">
    <div className="mb-6 flex flex-wrap justify-end gap-2" data-html2canvas-ignore>
      <Button variant="outline" onClick={() => window.print()}><Printer />Print</Button>
      <Button className="workspace-primary" onClick={download} disabled={busy}>{busy ? <Loader2 className="animate-spin" /> : <Download />}{busy ? "Preparing…" : "Download PDF"}</Button>
    </div>
    {error && <p role="alert" className="mb-4 text-sm text-destructive" data-html2canvas-ignore>{error}</p>}
    <div className="mb-8 grid gap-5 border-y border-border py-6 sm:grid-cols-2" data-html2canvas-ignore>
      <label className="text-sm font-medium sm:col-span-2">Customer<select aria-label="Delivery customer" className={inputClass} value={customerId} onChange={(event) => {
        const selected = customers.find((customer) => customer.id === event.target.value);
        setCustomerId(selected?.id ?? "");
        setCustomerName(selected?.name ?? "");
        setAddress(selected?.address ?? "");
      }}>
        <option value="">{customers.length ? "Choose a customer" : "No saved customers"}</option>
        {customers.map((customer) => <option key={customer.id} value={customer.id}>{customer.name}</option>)}
      </select></label>
      <label className="text-sm font-medium sm:col-span-2">Customer name<input aria-label="Delivery customer name" className={inputClass} value={customerName} onChange={(event) => { setCustomerId(""); setCustomerName(event.target.value); }} /></label>
      <label className="text-sm font-medium sm:col-span-2">Delivery address<textarea aria-label="Delivery address" rows={3} className={inputClass} value={address} onChange={(event) => setAddress(event.target.value)} /></label>
      <label className="text-sm font-medium">Delivery date<input aria-label="Delivery date" type="date" className={inputClass} value={date} onChange={(event) => setDate(event.target.value)} /></label>
      <label className="text-sm font-medium">Delivery time<input aria-label="Delivery time" type="time" className={inputClass} value={time} onChange={(event) => setTime(event.target.value)} /></label>
      <label className="text-sm font-medium">Receiver’s name<input aria-label="Receiver’s name" className={inputClass} value={receiver} onChange={(event) => setReceiver(event.target.value)} /></label>
      <label className="text-sm font-medium">Number of boxes<input aria-label="Number of boxes" type="number" min="0" step="1" className={inputClass} value={boxes} onChange={(event) => setBoxes(event.target.value)} /></label>
      <div className="sm:col-span-2"><ReceiverSignature value={signature} onChange={setSignature} /></div>
    </div>
    <article ref={documentRef} aria-label="Delivery Note preview" className="delivery-receipt mx-auto max-w-4xl rounded-md border border-border bg-card p-5 text-card-foreground sm:p-10">
      <header className="flex flex-wrap items-start justify-between gap-5 border-b-2 border-primary pb-6">
        <div className="flex items-center gap-3"><img src={logoUrl} alt="MC Pharmaceutical Wholesale" className="h-16 w-16 object-contain" /><div><p className="text-base font-bold">MC Pharmaceutical Wholesale Ltd.</p><p className="mt-1 whitespace-pre-line text-xs text-muted-foreground">{companyAddress}</p></div></div>
        <h2 className="text-2xl font-bold text-primary">Delivery Note</h2>
      </header>
      <section className="border-b border-border py-7"><h3 className="text-xs font-semibold uppercase text-muted-foreground">Delivery address</h3>{customerName && <p className="mt-3 break-words text-base font-semibold">{customerName}</p>}<p className="mt-2 min-h-16 whitespace-pre-line break-words text-base">{address || "—"}</p></section>
      <section className="grid grid-cols-2 gap-6 border-b border-border py-7"><div><h3 className="text-xs font-semibold uppercase text-muted-foreground">Date</h3><p className="mt-3 text-base">{date ? date.split("-").reverse().join("/") : "—"}</p></div><div><h3 className="text-xs font-semibold uppercase text-muted-foreground">Time</h3><p className="mt-3 text-base">{time || "—"}</p></div></section>
      <section className="border-b border-border py-7"><h3 className="text-xs font-semibold uppercase text-muted-foreground">Number of boxes</h3><p className="mt-3 text-2xl font-bold tabular-nums">{boxes || "—"}</p></section>
      <footer className="pt-7"><h3 className="text-xs font-semibold uppercase text-muted-foreground">Received by</h3><p className="mt-3 break-words text-base">{receiver || "—"}</p><p className="mt-6 text-xs font-semibold uppercase text-muted-foreground">Signature</p><div className="mt-2 h-28 border-b border-border">{signature && <img src={signature} alt="Receiver’s signature" className="h-full max-w-full object-contain object-left" />}</div></footer>
    </article>
  </div>;
}