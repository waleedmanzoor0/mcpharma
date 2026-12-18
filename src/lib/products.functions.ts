import { createServerFn } from "@tanstack/react-start";
import { requireWorkspace } from "./gate.functions";

export type CatalogProduct = { id: string; name: string; batchNo: string; expDate: string };

export const listProducts = createServerFn({ method: "GET" }).middleware([requireWorkspace]).handler(async ({ context }) => {
  try {
    const supabase = context.workspaceDb;
    const { data, error } = await supabase.from("products").select("id, name, batch_no, expiry_date").order("name");
    if (error) return [] as CatalogProduct[];
    return (data ?? []).map((p) => ({ id: p.id, name: p.name, batchNo: p.batch_no ?? "", expDate: p.expiry_date ?? "" }));
  } catch {
    return [] as CatalogProduct[];
  }
});

export const addProduct = createServerFn({ method: "POST" })
  .middleware([requireWorkspace])
  .inputValidator((input: { name: string; batchNo?: string; expDate?: string }) => input)
  .handler(async ({ data, context }) => {
    const name = data.name.trim();
    if (!name) return { ok: false, reason: "empty" as const };
    try {
      const supabase = context.workspaceDb;
      const { error } = await supabase.from("products").insert({
        name,
        batch_no: data.batchNo?.trim() || null,
        expiry_date: data.expDate?.trim() || null,
      });
      if (!error) return { ok: true as const };
      if (error.code === "23505") return { ok: false, reason: "duplicate" as const };
      return { ok: false, reason: "failed" as const };
    } catch {
      return { ok: false, reason: "failed" as const };
    }
  });

export const updateProduct = createServerFn({ method: "POST" })
  .middleware([requireWorkspace])
  .inputValidator((input: { id: string; name: string; batchNo: string; expDate: string }) => input)
  .handler(async ({ data, context }) => {
    const name = data.name.trim();
    if (!name) return { ok: false as const, reason: "empty" as const };
    try {
      const supabase = context.workspaceDb;
      const { error } = await supabase
        .from("products")
        .update({ name, batch_no: data.batchNo.trim() || null, expiry_date: data.expDate.trim() || null })
        .eq("id", data.id);
      if (!error) return { ok: true as const };
      if (error.code === "23505") return { ok: false as const, reason: "duplicate" as const };
      return { ok: false as const, reason: "failed" as const };
    } catch {
      return { ok: false as const, reason: "failed" as const };
    }
  });

export const deleteProduct = createServerFn({ method: "POST" })
  .middleware([requireWorkspace])
  .inputValidator((input: { id: string }) => input)
  .handler(async ({ data, context }) => {
    try {
      const supabase = context.workspaceDb;
      const { error } = await supabase.from("products").delete().eq("id", data.id);
      return { ok: !error };
    } catch {
      return { ok: false };
    }
  });
