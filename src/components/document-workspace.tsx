import { useState, type ReactNode } from "react";
import { useRouter } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { LockKeyhole } from "lucide-react";
import { lockWorkspace } from "@/lib/gate.functions";
import { Check, ChevronRight, Download, FilePlus2, FileText, History, Loader2, Menu, PanelLeftClose, PanelLeftOpen, Package, Plus, Printer, Receipt, Save, Truck, Users, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import logoUrl from "@/assets/logo.jpg";

type Section = "products" | "customers" | "history" | "statement" | "delivery-receipt" | "inventory" | null;
type Props = {
  section: Section;
  onSection: (section: Section) => void;
  mode: "invoice" | "delivery";
  onMode: (mode: "invoice" | "delivery") => void;
  number: string;
  customer: string;
  lines: number;
  total: string;
  busy: boolean;
  saveState: "idle" | "saving" | "saved";
  onSave: () => void;
  onPrint: () => void;
  onDownload: () => void;
  onNew: () => void;
  onAdd: () => void;
  children: ReactNode;
};

const navigation = [
  { section: null, label: "Documents", icon: Receipt },
  { section: "delivery-receipt", label: "Delivery Note", icon: Truck },
  { section: "products", label: "Products", icon: Package },
  { section: "inventory", label: "Inventory Control", icon: Package },
  { section: "customers", label: "Customers", icon: Users },
  { section: "history", label: "History", icon: History },
  { section: "statement", label: "Statement", icon: FileText },
] as const;

export function DocumentWorkspace(props: Props) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const lock = useServerFn(lockWorkspace);
  const [locking, setLocking] = useState(false);
  const [lockError, setLockError] = useState(false);
  const lockNow = async () => {
    setLocking(true); setLockError(false);
    try { await lock(); queryClient.clear(); await router.navigate({ to: "/unlock" }); }
    catch { setLockError(true); setLocking(false); }
  };
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const title = navigation.find((item) => item.section === props.section)?.label ?? "Documents";
  const menu = (mini: boolean, mobile = false) => (
    <nav aria-label="Workspace" className="workspace-navigation">
      {navigation.map(({ section, label, icon: Icon }) => (
        <Button key={label} variant="ghost" title={mini ? label : undefined} aria-label={label}
          onClick={() => { props.onSection(section); if (mobile) setMobileOpen(false); }}
          aria-current={props.section === section ? "page" : undefined}
          className={"workspace-nav " + (props.section === section ? "workspace-nav-active" : "")}>
          <Icon />{!mini && <><span>{label}</span><ChevronRight className="ml-auto" /></>}
        </Button>
      ))}
    </nav>
  );
  return (
    <main className={"workspace min-h-screen font-sans print:bg-card " + (collapsed ? "workspace-collapsed" : "")}>
      <aside className="workspace-sidebar print:hidden" data-html2canvas-ignore>
        <div className={"flex items-center gap-3 py-6 " + (collapsed ? "justify-center px-2" : "px-5")}>
          <img src={logoUrl} alt="MC Pharmaceutical Wholesale" className="h-10 w-10 rounded-md bg-card object-contain p-1" />
          {!collapsed && <div><p className="text-sm font-extrabold text-workspace-sidebar-foreground">MC Pharma</p><p className="mt-1 text-[11px] text-workspace-sidebar-muted">Wholesale workspace</p></div>}
        </div>
        {!collapsed && <p className="px-6 pb-3 pt-5 text-[10px] font-semibold uppercase text-workspace-sidebar-muted">Workspace</p>}
        {menu(collapsed)}
        {!collapsed && <div className="mt-auto border-t border-workspace-sidebar-muted/20 px-6 py-5">
          <p className="text-xs font-semibold text-workspace-sidebar-foreground">MC Pharmaceutical Wholesale Ltd.</p>
          <p className="mt-2 text-[11px] text-workspace-sidebar-muted">Nottingham, United Kingdom</p>
        </div>}
      </aside>
      <div className="workspace-main">
        <header className="workspace-topbar print:hidden" data-html2canvas-ignore>
          <div className="flex min-w-0 items-center gap-2 text-xs text-muted-foreground">
            <Button variant="ghost" size="icon" className="hidden lg:inline-flex" aria-label={collapsed ? "Expand side menu" : "Collapse side menu"} title={collapsed ? "Expand side menu" : "Collapse side menu"} aria-expanded={!collapsed} onClick={() => setCollapsed((value) => !value)}>{collapsed ? <PanelLeftOpen /> : <PanelLeftClose />}</Button>
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild><Button variant="ghost" size="icon" className="lg:hidden" aria-label="Open side menu" title="Open side menu"><Menu /></Button></SheetTrigger>
              <SheetContent side="left" aria-describedby={undefined} className="workspace-mobile-menu flex w-72 max-w-[85vw] flex-col bg-workspace-sidebar p-0 text-workspace-sidebar-foreground print:hidden">
                <div className="flex items-center gap-3 px-5 py-6 pr-12"><img src={logoUrl} alt="MC Pharmaceutical Wholesale" className="h-10 w-10 rounded-md bg-card object-contain p-1" /><SheetTitle className="text-base text-workspace-sidebar-foreground">MC Pharma</SheetTitle></div>
                {menu(false, true)}
              </SheetContent>
            </Sheet>
            <span>Workspace</span><ChevronRight className="h-3 w-3" /><span className="font-semibold text-foreground">{title}</span>
          </div>
          <div className="flex items-center gap-2">{lockError && <span role="alert" className="text-xs text-destructive">Could not lock. Try again.</span>}<Button variant="ghost" size="icon" disabled={locking} onClick={lockNow} aria-label="Lock workspace" title="Lock workspace"><LockKeyhole /></Button><span className="hidden text-xs text-muted-foreground sm:inline">MC Pharmaceutical Wholesale</span><span className="flex h-8 w-8 items-center justify-center rounded-full bg-workspace-accent text-xs font-bold text-workspace-accent-foreground">MC</span></div>
        </header>
        <div className="workspace-content print:p-0">
          <section className="mb-6 print:hidden" data-html2canvas-ignore>
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div><p className="mb-1 text-xs font-medium text-workspace-brand">MC PHARMA / {props.section ? "RECORDS" : "DOCUMENTS"}</p><h1 className="text-2xl font-bold text-foreground sm:text-3xl">{props.section ? (props.section === "inventory" ? "Inventory Control" : props.section === "delivery-receipt" ? "Delivery Note" : props.section === "statement" ? "Customer statements" : title === "History" ? "Document history" : `Your ${title.toLowerCase()}`) : "Document studio"}</h1></div>
              <Button variant="outline" onClick={() => { props.onNew(); props.onSection(null); }}><FilePlus2 />New document</Button>
            </div>
          </section>
          {!props.section && <>
            <div className="workspace-toolbar print:hidden" data-html2canvas-ignore>
              <div role="group" aria-label="Document type" className="grid grid-cols-2 gap-1 rounded-md bg-workspace-surface p-1">
                {([ ["invoice", "Invoice", Receipt], ["delivery", "Delivery Note", Truck] ] as const).map(([mode, label, Icon]) => (
                  <Button key={mode} variant="ghost" aria-pressed={props.mode === mode} onClick={() => props.onMode(mode)} className={"h-9 px-3 " + (props.mode === mode ? "bg-card text-workspace-brand shadow-sm hover:bg-card" : "text-muted-foreground")}><Icon />{label}</Button>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <Button variant="ghost" onClick={props.onSave} disabled={props.saveState === "saving"}>{props.saveState === "saved" ? <Check /> : props.saveState === "saving" ? <Loader2 className="animate-spin" /> : <Save />}<span>{props.saveState === "saved" ? "Saved" : props.saveState === "saving" ? "Saving…" : "Save"}</span></Button>
                <Button variant="outline" onClick={props.onPrint}><Printer />Print</Button>
                <Button onClick={props.onDownload} disabled={props.busy} className="workspace-primary">{props.busy ? <Loader2 className="animate-spin" /> : <Download />}{props.busy ? "Preparing…" : "Download PDF"}</Button>
              </div>
            </div>
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 text-xs print:hidden" data-html2canvas-ignore>
              <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1"><span className="font-semibold text-foreground">{props.number}</span><span className="text-muted-foreground">{props.customer || "No customer selected"}</span></div>
              <div className="flex items-center gap-3 text-muted-foreground"><span>{props.lines} {props.lines === 1 ? "product line" : "product lines"}</span>{props.mode === "invoice" && <span className="font-semibold tabular-nums text-workspace-brand">{props.total}</span>}</div>
            </div>
          </>}
          {props.section && <div className="mb-4 flex justify-end print:hidden"><Button variant="ghost" size="sm" onClick={() => props.onSection(null)}><X />Back to document</Button></div>}
          {props.children}
          {!props.section && <div className="mx-auto mt-5 flex max-w-4xl items-center justify-between print:hidden" data-html2canvas-ignore><Button variant="outline" onClick={props.onAdd} className="border-dashed border-workspace-brand/40 text-workspace-brand"><Plus />Add product</Button><span className="text-xs text-muted-foreground">{props.mode === "invoice" ? "Invoice" : "Delivery note"} · {props.number}</span></div>}
        </div>
      </div>
    </main>
  );
}