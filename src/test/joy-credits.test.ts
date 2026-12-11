import { describe, expect, it, vi, beforeEach } from "vitest";

const rpc = vi.fn();
const adminRpc = vi.fn();
const generatePlan = vi.fn();
vi.mock("@tanstack/react-start/server", () => ({ setResponseHeader: vi.fn() }));
vi.mock("@/integrations/supabase/auth-middleware", () => ({ requireSupabaseAuth: {} }));
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: { rpc: adminRpc } }));
vi.mock("@/features/itinerary/generate.server", () => ({ generatePlan }));
vi.mock("@tanstack/react-start", () => ({
  createServerFn: () => { const b: any = { middleware: () => b, inputValidator: (v: any) => { b.v = v; return b; }, handler: (h: any) => (args: any) => h({ ...args, data: b.v ? b.v(args.data) : args.data }) }; return b; },
}));

const ctx = () => ({
  userId: "u1",
  supabase: {
    rpc: (fn: string, a: unknown) => rpc(fn, a),
    from: () => ({ select: () => ({ eq: () => ({ single: async () => ({ data: { celebration_type: "christmas", expected_guests: 5, location_kind: "home" }, error: null }) }) }) }),
  },
});
const data = { celebrationId: "7f1c0c1e-8a4b-4d6c-9f2a-1b2c3d4e5f60", description: "Cena navideña tranquila en familia", minutes: 60, language: "es" };

describe("Joy AI credits", () => {
  beforeEach(() => { rpc.mockReset(); adminRpc.mockReset(); generatePlan.mockReset(); });
  it("blocks generation when the monthly allowance is used up", async () => {
    rpc.mockImplementation(async (fn: string) => fn === "is_celebration_host" ? { data: true, error: null } : { data: null, error: null });
    const { generateItinerary } = await import("@/features/itinerary/itinerary.functions");
    const r = await (generateItinerary as any)({ context: ctx(), data });
    expect(r).toEqual({ ok: false, error: "no_credits" });
    expect(generatePlan).not.toHaveBeenCalled();
  });
  it("refunds the credit when generation fails", async () => {
    rpc.mockImplementation(async (fn: string) => fn === "is_celebration_host" ? { data: true, error: null } : { data: "credit-1", error: null });
    generatePlan.mockResolvedValue({ ok: false, error: "unavailable" });
    const { generateItinerary } = await import("@/features/itinerary/itinerary.functions");
    await (generateItinerary as any)({ context: ctx(), data });
    expect(adminRpc).toHaveBeenCalledWith("ai_refund_credit", { _id: "credit-1", _user: "u1" });
  });
  it("keeps the credit when generation succeeds", async () => {
    rpc.mockImplementation(async (fn: string) => fn === "is_celebration_host" ? { data: true, error: null } : { data: "credit-2", error: null });
    generatePlan.mockResolvedValue({ ok: true, plan: {} });
    const { generateItinerary } = await import("@/features/itinerary/itinerary.functions");
    await (generateItinerary as any)({ context: ctx(), data });
    expect(adminRpc).not.toHaveBeenCalled();
  });
});
