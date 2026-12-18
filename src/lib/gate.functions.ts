import { createMiddleware, createServerFn } from "@tanstack/react-start";
import { z } from "zod";

export const requireWorkspace = createMiddleware({ type: "function" }).server(async ({ next }) => {
  const { requireUnlocked } = await import("./gate.server");
  await requireUnlocked();
  // This single-owner gate authorizes private access; never load the privileged
  // client until the encrypted session has been verified.
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return next({ context: { workspaceDb: supabaseAdmin } });
});

export const getGateStatus = createServerFn({ method: "GET" }).handler(async () => {
  const { isUnlocked } = await import("./gate.server");
  return { unlocked: await isUnlocked() };
});

export const unlockWorkspace = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => z.object({ password: z.string().min(1).max(1024) }).parse(input))
  .handler(async ({ data }) => {
    const { attemptKey, gateSession, passwordMatches, passwordVersion } = await import("./gate.server");
    const expected = process.env["SITE_PASSWORD"];
    if (!expected) throw new Error("Private workspace is not configured");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: allowed, error } = await supabaseAdmin.rpc("consume_workspace_attempt", { key: attemptKey() });
    if (error || !allowed) return { ok: false, limited: true };
    if (!passwordMatches(data.password, expected)) return { ok: false, limited: false };
    const session = await gateSession();
    await session.update({ unlocked: true, version: passwordVersion() });
    return { ok: true, limited: false };
  });

export const lockWorkspace = createServerFn({ method: "POST" }).handler(async () => {
  const { gateSession } = await import("./gate.server");
  await (await gateSession()).clear();
  return { ok: true };
});

export const getWorkspaceDetails = createServerFn({ method: "GET" }).middleware([requireWorkspace]).handler(async () => ({
  address: "1A Forester Street, Netherfield", city: "Nottingham, NG4 2LJ",
  accountName: "MC PHARMACEUTICAL WH", accountNumber: "83852441", sortCode: "51-70-06",
}));