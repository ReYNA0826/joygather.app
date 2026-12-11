import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ handlers: [] as Array<(args: { context: { userId: string }; data: { force?: boolean } }) => Promise<unknown>>, provider: vi.fn(), upsert: vi.fn(), from: vi.fn() }));
vi.mock("@tanstack/react-start", () => ({ createServerFn: () => {
  const builder = { middleware: () => builder, inputValidator: () => builder, handler: (fn: typeof mocks.handlers[number]) => { mocks.handlers.push(fn); return fn; } }; return builder;
} }));
vi.mock("@tanstack/react-start/server", () => ({ setResponseHeader: vi.fn() }));
vi.mock("@/integrations/supabase/auth-middleware", () => ({ requireSupabaseAuth: {} }));
vi.mock("@/lib/billing.server", async (orig) => {
  const actual = await orig<typeof import("@/lib/billing.server")>();
  return { fetchVerifiedSubscription: mocks.provider, verifyAndStore: (u: string, k: string, a: Parameters<typeof actual.verifyAndStore>[2], n?: number) => actual.verifyAndStore(u, k, a, n, mocks.provider) };
});
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: { from: mocks.from } }));
import "@/lib/billing.functions";
const refresh = async (force = false) => {
  const handler = mocks.handlers[1]; if (!handler) throw new Error("Missing refresh handler");
  return handler({ context: { userId: "fixture-user" }, data: { force } });
};
beforeEach(() => { vi.clearAllMocks(); vi.stubEnv("REVENUECAT_SECRET_API_KEY", "fixture-key"); mocks.from.mockReturnValue({ upsert: mocks.upsert }); mocks.upsert.mockResolvedValue({ error: null }); });
afterEach(() => vi.unstubAllEnvs());
describe("server refresh persistence", () => {
  it("never saves a provider outage as verified Free", async () => { mocks.provider.mockRejectedValue(new Error("billing_verification_unavailable")); expect(await refresh()).toMatchObject({ verified: false, premium: false }); expect(mocks.upsert).not.toHaveBeenCalled(); });
  it("never writes sandbox evidence to the shared Premium gate", async () => { mocks.provider.mockRejectedValue(new Error("billing_environment_mismatch")); expect(await refresh(true)).toMatchObject({ verified: false, premium: false, reason: "environmentMismatch" }); expect(mocks.upsert).not.toHaveBeenCalled(); });
  it("requires the provider on every refresh, never reuses an old cache without environment provenance", async () => { mocks.provider.mockResolvedValue({ premium: true, expiresAt: null, managementUrl: null }); await refresh(); await refresh(); expect(mocks.provider).toHaveBeenCalledTimes(2); });
  it("bounds a confirmed cache to two minutes and writes only the authenticated user", async () => {
    vi.useFakeTimers(); vi.setSystemTime(new Date("2026-12-10T15:38:00Z"));
    try { mocks.provider.mockResolvedValue({ premium: true, expiresAt: null, managementUrl: null }); expect(await refresh(true)).toMatchObject({ verified: true, premium: true }); expect(mocks.upsert).toHaveBeenCalledWith(expect.objectContaining({ user_id: "fixture-user", environment: "production", verified_at: "2026-12-10T15:38:00.000Z", valid_until: "2026-12-10T15:40:00.000Z" })); } finally { vi.useRealTimers(); }
  });
  it("a failed cache write does not advertise verified Premium", async () => { mocks.provider.mockResolvedValue({ premium: true, expiresAt: null, managementUrl: null }); mocks.upsert.mockResolvedValue({ error: { code: "fixture-error" } }); expect(await refresh()).toMatchObject({ verified: false, premium: false }); });
});
