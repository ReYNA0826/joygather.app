import { describe, expect, it } from "vitest";
import { safeManagementUrl, verifySubscriptionEvidence } from "@/features/billing/verification";
import { sortPackages } from "@/features/billing/constants";
const now = Date.parse("2026-12-10T15:38:00Z");
const expiry = now + 60_000;
const active = [{ entitlement_id: "fixture-premium", expires_at: expiry }];
const sub = (environment = "production", extra = {}) => ({ environment, gives_access: true, ends_at: expiry, current_period_ends_at: expiry, entitlements: { items: [{ id: "fixture-premium" }], next_page: null }, ...extra });
const verify = (subscriptions: unknown[], entitlements = active) => verifySubscriptionEvidence(entitlements, subscriptions, "fixture-premium", now, "production");
describe("subscription environment rules", () => {
  it("production and sandbox are segregated with the same entitlement ID", () => { expect(verify([sub()]).premium).toBe(true); expect(() => verify([sub("sandbox")])).toThrow("billing_environment_mismatch"); });
  it("sandbox evidence is usable only with an explicit separate test policy, never the production verifier", () => { expect(verifySubscriptionEvidence(active, [sub("sandbox")], "fixture-premium", now, "sandbox").premium).toBe(true); });
  it("mixed environments use only the production expiration", () => { expect(verify([sub("sandbox", { ends_at: now + 999_999 }), sub()]).expiresAt).toBe(new Date(expiry).toISOString()); });
  it("unknown environment cannot grant access", () => { expect(() => verify([sub("unknown")])).toThrow(); });
  it("missing environment cannot grant access", () => { expect(() => verify([{ gives_access: true }])).toThrow(); });
  it("incomplete entitlement pagination cannot grant access", () => { expect(() => verify([sub("production", { entitlements: { items: [], next_page: "/v2/next" } })])).toThrow("billing_evidence_incomplete"); });
  it("expired subscription cannot use an unrelated active entitlement", () => { expect(() => verify([sub("production", { ends_at: now })])).toThrow(); });
  it("respects provider-confirmed grace access after a period boundary", () => { expect(verify([sub("production", { current_period_ends_at: now - 1 })]).premium).toBe(true); });
  it("revocation cannot use the cached active entitlement", () => { expect(() => verify([sub("production", { gives_access: false })])).toThrow(); });
  it("only a successful empty provider response confirms Free", () => { expect(verify([], [])).toEqual({ premium: false, expiresAt: null, managementUrl: null }); });
  it("valid lifetime production evidence does not invent an expiration", () => { expect(verifySubscriptionEvidence([{ entitlement_id: "fixture-premium", expires_at: null }], [sub("production", { ends_at: null, current_period_ends_at: null })], "fixture-premium", now, "production").expiresAt).toBe(null); });
});
describe("provider management links", () => {
  it("accepts provider HTTPS but never credentials or insecure schemes", () => { expect(safeManagementUrl("https://billing.revenuecat.com/subscription")).toBe("https://billing.revenuecat.com/subscription"); for (const url of ["http://billing.revenuecat.com", "javascript:alert(1)", "https://user:password@example.com", "/cancel", null]) expect(safeManagementUrl(url)).toBe(null); });
  it("absent management link remains absent", () => { expect(verify([sub()]).managementUrl).toBe(null); });
});
it("sorts provider monthly and annual packages without inventing products or prices", () => { expect(sortPackages([{ identifier: "$rc_annual" }, { identifier: "$rc_monthly" }]).map((p) => p.identifier)).toEqual(["$rc_monthly", "$rc_annual"]); });
