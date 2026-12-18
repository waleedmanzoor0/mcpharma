import { createServerFn } from "@tanstack/react-start";
import type { Json } from "@/integrations/supabase/types";
import { requireWorkspace } from "./gate.functions";
import type { LineItem } from "./invoice";

export type Customer = { id: string; name: string; address: string };
export type DocType = "invoice" | "delivery";
export type SavedDoc = {
  id: string; docType: DocType; number: string; date: string;
  shipName: string; shipAddress: string; items: LineItem[]; total: number; updatedAt: string;
};

export const listCustomers = createServerFn({ method: "GET" }).middleware([requireWorkspace]).handler(async ({ context }) => {
  try {
    const { data, error } = await context.workspaceDb.from("customers").select("id, name, address").order("name");
    if (error) return [] as Customer[];
    return (data ?? []) as Customer[];
  } catch {
    return [] as Customer[];
  }
});

export const saveCustomer = createServerFn({ method: "POST" })
  .middleware([requireWorkspace])
  .inputValidator((input: { name: string; address: string }) => input)
  .handler(async ({ data, context }) => {
    const name = data.name.trim();
    if (!name) return { ok: false as const, reason: "empty" as const };
    try {
      // Same name updates the stored address instead of creating a duplicate.
      const { error } = await context.workspaceDb.from("customers").upsert({ name, address: data.address }, { onConflict: "name" });
      return error ? { ok: false as const, reason: "failed" as const } : { ok: true as const };
    } catch {
      return { ok: false as const, reason: "failed" as const };
    }
  });

export const deleteCustomer = createServerFn({ method: "POST" })
  .middleware([requireWorkspace])
  .inputValidator((input: { id: string }) => input)
  .handler(async ({ data, context }) => {
    try {
      const { error } = await context.workspaceDb.from("customers").delete().eq("id", data.id);
      return { ok: !error };
    } catch {
      return { ok: false };
    }
  });

export const listDocuments = createServerFn({ method: "GET" }).middleware([requireWorkspace]).handler(async ({ context }) => {
  try {
    const { data, error } = await context.workspaceDb
      .from("documents")
      .select("id, doc_type, number, doc_date, ship_name, ship_address, items, total, updated_at")
      .order("updated_at", { ascending: false })
      .limit(500);
    if (error) return [] as SavedDoc[];
    return (data ?? []).map((d) => ({
      id: d.id, docType: d.doc_type as DocType, number: d.number, date: d.doc_date,
      shipName: d.ship_name, shipAddress: d.ship_address, items: (d.items as unknown as LineItem[]) ?? [],
      total: Number(d.total), updatedAt: d.updated_at,
    }));
  } catch {
    return [] as SavedDoc[];
  }
});

export const saveDocument = createServerFn({ method: "POST" })
  .middleware([requireWorkspace])
  .inputValidator((input: { docType: DocType; number: string; date: string; shipName: string; shipAddress: string; items: LineItem[]; total: number }) => input)
  .handler(async ({ data, context }) => {
    const number = data.number.trim();
    if (!number) return { ok: false as const };
    try {
      // A document is identified by its type + number; saving again overwrites it.
      const { error } = await context.workspaceDb.from("documents").upsert(
        {
          doc_type: data.docType, number, doc_date: data.date, ship_name: data.shipName,
          ship_address: data.shipAddress, items: data.items as unknown as Json, total: data.total,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "doc_type,number" },
      );
      return { ok: !error };
    } catch {
      return { ok: false as const };
    }
  });

export const deleteDocument = createServerFn({ method: "POST" })
  .middleware([requireWorkspace])
  .inputValidator((input: { id: string }) => input)
  .handler(async ({ data, context }) => {
    try {
      const { error } = await context.workspaceDb.from("documents").delete().eq("id", data.id);
      return { ok: !error };
    } catch {
      return { ok: false };
    }
  });
