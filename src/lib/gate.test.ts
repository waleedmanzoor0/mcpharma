import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({ unlocked: false, version: "", db: vi.fn(), allowed: true }));
vi.mock("@tanstack/react-start/server", () => ({
  getRequestIP: () => "test-address",
  setResponseHeader: vi.fn(),
  useSession: async () => ({
    data: { unlocked: state.unlocked, version: state.version },
    update: async (v: { unlocked: boolean; version: string }) => { state.unlocked = v.unlocked; state.version = v.version; },
    clear: async () => { state.unlocked = false; state.version = ""; },
  }),
}));
vi.mock("@tanstack/react-start", () => ({
  createMiddleware: () => ({ server: (handler: unknown) => handler }),
  createServerFn: () => {
    const middleware: Array<(args: { next: () => Promise<unknown> }) => Promise<unknown>> = [];
    const builder = {
      middleware: (items: typeof middleware) => { middleware.push(...items); return builder; },
      inputValidator: () => builder,
      handler: (handler: (args: { data: unknown; context: unknown }) => unknown) => async (args?: { data: unknown }) => {
        let context: unknown = {};
        for (const m of middleware) await m({ next: async (...values: unknown[]) => { context = (values[0] as { context: unknown }).context; } });
        return handler({ data: args?.data, context });
      },
    };
    return builder;
  },
}));
vi.mock("@/integrations/supabase/client.server", () => ({
  supabaseAdmin: { from: state.db, rpc: async () => ({ data: state.allowed, error: null }) },
}));

import { isUnlocked, passwordMatches, passwordVersion } from "./gate.server";
import { lockWorkspace, unlockWorkspace } from "./gate.functions";
import { addProduct, deleteProduct, listProducts, updateProduct } from "./products.functions";
import { deleteCustomer, deleteDocument, listCustomers, listDocuments, saveCustomer, saveDocument } from "./records.functions";
import { adjustInventory, listInventory } from "./inventory.functions";

beforeEach(() => {
  vi.stubEnv("SITE_PASSWORD", "fixture-only-password");
  vi.stubEnv("SESSION_SECRET", "fixture-only-session-secret-for-unit-tests");
  state.unlocked = false; state.version = ""; state.allowed = true; state.db.mockClear();
});

describe("Private workspace", () => {
  it("rejects an incorrect password without unlocking", async () => {
    expect(passwordMatches("incorrect", "fixture-only-password")).toBe(false);
    expect((await unlockWorkspace({ data: { password: "incorrect" } })).ok).toBe(false);
    expect(await isUnlocked()).toBe(false);
  });
  it("unlocks with the correct password", async () => {
    expect((await unlockWorkspace({ data: { password: "fixture-only-password" } })).ok).toBe(true);
    expect(await isUnlocked()).toBe(true);
  });
  it("locks again when requested", async () => {
    state.unlocked = true; state.version = passwordVersion();
    await lockWorkspace();
    expect(await isUnlocked()).toBe(false);
  });
  it("invalidates old sessions when the password changes", async () => {
    state.unlocked = true; state.version = passwordVersion();
    vi.stubEnv("SITE_PASSWORD", "different-fixture-password");
    expect(await isUnlocked()).toBe(false);
  });
  it("rejects even a correct password when rate limited", async () => {
    state.allowed = false;
    expect((await unlockWorkspace({ data: { password: "fixture-only-password" } })).ok).toBe(false);
    expect(await isUnlocked()).toBe(false);
  });
  it.each([
    ["list products", listProducts], ["add product", addProduct],
    ["update product", updateProduct], ["delete product", deleteProduct],
    ["list customers", listCustomers], ["save customer", saveCustomer],
    ["delete customer", deleteCustomer], ["list documents", listDocuments],
    ["save document", saveDocument], ["delete document", deleteDocument],
    ["list inventory", listInventory], ["adjust stock", adjustInventory],
  ])("blocks %s before any private database access", async (_name, operation) => {
    await expect(operation({ data: {} } as never)).rejects.toThrow("Workspace locked");
    expect(state.db).not.toHaveBeenCalled();
  });
});