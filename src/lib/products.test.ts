import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => {
  const calls: Array<Record<string, unknown>> = [];
  const db = {
    from: () => ({
      update: (payload: Record<string, unknown>) => {
        calls.push(payload);
        return { eq: () => ({ error: state.error }) };
      },
    }),
  };
  return { calls, error: null as { code?: string } | null, db };
});

vi.mock("./gate.functions", () => ({ requireWorkspace: {} }));

vi.mock("@tanstack/react-start", () => ({
  createServerFn: () => {
    type Handler = (args: { data: unknown; context: unknown }) => unknown;
    type Builder = {
      middleware: () => Builder;
      inputValidator: () => Builder;
      handler: (handler: Handler) => (args: { data: unknown }) => unknown;
    };
    const builder: Builder = {
      middleware: () => builder,
      inputValidator: () => builder,
      handler: (handler: Handler) => (args: { data: unknown }) =>
        handler({ data: args.data, context: { workspaceDb: state.db } }),
    };
    return builder;
  },
}));

import { updateProduct } from "./products.functions";

const id = "3f2b1c9a-7d4e-4b8a-9c1a-2e6f5a8b0d11";

beforeEach(() => {
  state.calls.length = 0;
  state.error = null;
});

describe("renaming a saved product", () => {
  it("saves a trimmed new name together with batch and expiry", async () => {
    const res = await updateProduct({ data: { id, name: "  Amoxicillin 500mg  ", batchNo: "A-118", expDate: "2027-03-01" } });
    expect(res).toEqual({ ok: true });
    expect(state.calls[0]).toEqual({ name: "Amoxicillin 500mg", batch_no: "A-118", expiry_date: "2027-03-01" });
  });

  it("reports a duplicate name without saving", async () => {
    state.error = { code: "23505" };
    const res = await updateProduct({ data: { id, name: "Paracetamol 500mg", batchNo: "P-004", expDate: "" } });
    expect(res).toEqual({ ok: false, reason: "duplicate" });
  });

  it("rejects a blank name before touching the database", async () => {
    const res = await updateProduct({ data: { id, name: "   ", batchNo: "A-118", expDate: "" } });
    expect(res).toEqual({ ok: false, reason: "empty" });
    expect(state.calls).toHaveLength(0);
  });

  it("reports a failure when the update errors", async () => {
    state.error = { code: "42P01" };
    const res = await updateProduct({ data: { id, name: "Ibuprofen 200mg", batchNo: "", expDate: "" } });
    expect(res).toEqual({ ok: false, reason: "failed" });
  });
});
