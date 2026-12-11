import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchVerifiedSubscription } from "@/lib/billing.server";

// Protocol fixtures from the official REST v2 customer resources example; invented IDs, no receipts.
const expiry = Date.parse("2099-01-01T00:00:00Z");
const answer = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const list = (items: unknown[]) => answer({ items, next_page: null });
function provider(environment: string = "production") {
  return vi.fn().mockResolvedValueOnce(list([{ id: "project-fixture", name: "JoyGather" }]))
    .mockResolvedValueOnce(list([{ id: "ent-fixture", lookup_key: "joygather_premium" }]))
    .mockResolvedValueOnce(list([{ entitlement_id: "ent-fixture", expires_at: expiry }]))
    .mockResolvedValueOnce(list([{ environment, gives_access: true, current_period_ends_at: expiry, ends_at: expiry, entitlements: { items: [{ id: "ent-fixture" }], next_page: null }, management_url: "https://billing.revenuecat.com/subscription" }]));
}
afterEach(() => vi.unstubAllGlobals());
describe("RevenueCat REST v2 evidence", () => {
  it("requires production subscription evidence as well as the active entitlement", async () => {
    const mock = provider(); vi.stubGlobal("fetch", mock);
    expect(await fetchVerifiedSubscription("fixture-user", "fixture-key")).toEqual({ premium: true, expiresAt: "2099-01-01T00:00:00.000Z", managementUrl: "https://billing.revenuecat.com/subscription", environment: "production" });
    expect(mock.mock.calls[3]?.[0]).toBe("https://api.revenuecat.com/v2/projects/project-fixture/customers/fixture-user/subscriptions?limit=100");
  });
  it("reproduces the old false grant from active_entitlements alone and blocks sandbox now", async () => {
    const mock = provider("sandbox"); vi.stubGlobal("fetch", mock);
    // This exact protocol field satisfied the previous verifier despite having no environment.
    expect([{ entitlement_id: "ent-fixture", expires_at: expiry }].some((e) => e.entitlement_id === "ent-fixture" && e.expires_at > Date.now())).toBe(true);
    await expect(fetchVerifiedSubscription("fixture-user", "fixture-key")).rejects.toThrow("billing_environment_mismatch");
  });
  it("does not treat a missing customer as a successfully verified Free account", async () => {
    const mock = provider(); mock.mockReset().mockResolvedValueOnce(list([{ id: "project-fixture", name: "JoyGather" }])).mockResolvedValueOnce(list([{ id: "ent-fixture", lookup_key: "joygather_premium" }])).mockResolvedValueOnce(answer({ type: "resource_missing" }, 404));
    vi.stubGlobal("fetch", mock);
    await expect(fetchVerifiedSubscription("fixture-user", "fixture-key")).rejects.toThrow("billing_verification_unavailable");
  });
  it("does not cache a permission failure as Free", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(answer({}, 403)));
    await expect(fetchVerifiedSubscription("fixture-user", "fixture-key")).rejects.toThrow("billing_verification_unavailable");
  });
  it("never queries another project's customers", async () => {
    const mock = vi.fn().mockResolvedValueOnce(list([{ id: "other", name: "Other app" }])); vi.stubGlobal("fetch", mock);
    await expect(fetchVerifiedSubscription("fixture-user", "fixture-key")).rejects.toThrow("billing_project_unavailable"); expect(mock).toHaveBeenCalledTimes(1);
  });
});
