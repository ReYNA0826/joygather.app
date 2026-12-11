import { describe, expect, it, vi } from "vitest";

const { state, generate } = vi.hoisted(() => ({
  state: { handler: null as null | ((args: { data: { celebrationId: string; description: string; minutes: number; language: "es" }; context: { userId: string; supabase: { rpc: ReturnType<typeof vi.fn>; from: ReturnType<typeof vi.fn> } } }) => Promise<unknown>) },
  generate: vi.fn(),
}));
vi.mock("@tanstack/react-start", () => ({ createServerFn: () => ({
  middleware() { return this; }, inputValidator() { return this; },
  handler(fn: NonNullable<typeof state.handler>) { state.handler ??= fn; return fn; },
}) }));
vi.mock("@tanstack/react-start/server", () => ({ setResponseHeader: vi.fn() }));
vi.mock("@/integrations/supabase/auth-middleware", () => ({ requireSupabaseAuth: {} }));
vi.mock("@/features/itinerary/generate.server", () => ({ generatePlan: generate }));
import "@/features/itinerary/itinerary.functions";

describe("itinerary host authorization", () => {
  it("refuses a signed-in non-host before reading the celebration or calling the model", async () => {
    const rpc = vi.fn().mockResolvedValue({ data: false, error: null });
    const from = vi.fn();
    if (!state.handler) throw new Error("missing handler");
    expect(await state.handler({ data: { celebrationId: "another-host-celebration", description: "A family celebration", minutes: 60, language: "es" }, context: { userId: "visitor", supabase: { rpc, from } } })).toEqual({ ok: false, error: "forbidden" });
    expect(rpc).toHaveBeenCalledWith("is_celebration_host", { _celebration_id: "another-host-celebration", _uid: "visitor" });
    expect(from).not.toHaveBeenCalled();
    expect(generate).not.toHaveBeenCalled();
  });
});