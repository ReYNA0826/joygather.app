import { describe, expect, it } from "vitest";
import { authorizationMatches, planWebhook } from "@/features/billing/webhook";

const U = "11111111-2222-4333-8444-555555555555";
const V = "66666666-7777-4888-9999-aaaaaaaaaaaa";
const ev = (type: string, extra: Record<string, unknown> = {}) => ({ event: { id: `evt-${type}`, type, environment: "PRODUCTION", app_user_id: U, ...extra } });

describe("RevenueCat webhook authorization", () => {
  it("accepts the exact secret, with or without Bearer", () => {
    expect(authorizationMatches("s3cret-value", "s3cret-value")).toBe(true);
    expect(authorizationMatches("Bearer s3cret-value", "s3cret-value")).toBe(true);
  });
  it("rejects missing, wrong or unconfigured secrets", () => {
    expect(authorizationMatches(null, "s3cret-value")).toBe(false);
    expect(authorizationMatches("s3cret-valuf", "s3cret-value")).toBe(false);
    expect(authorizationMatches("s3cret", "s3cret-value")).toBe(false);
    expect(authorizationMatches("anything", undefined)).toBe(false);
    expect(authorizationMatches("", "")).toBe(false);
  });
});

describe("RevenueCat webhook event plans", () => {
  for (const type of ["INITIAL_PURCHASE", "RENEWAL", "CANCELLATION", "UNCANCELLATION", "EXPIRATION", "BILLING_ISSUE", "PRODUCT_CHANGE", "REFUND", "SUBSCRIPTION_PAUSED"]) {
    it(`${type} in production re-verifies the user`, () => {
      expect(planWebhook(ev(type))).toMatchObject({ kind: "event", action: "reverify", users: [U] });
    });
  }
  it("TRANSFER re-verifies both sides", () => {
    const p = planWebhook(ev("TRANSFER", { app_user_id: null, transferred_from: [U], transferred_to: [V] }));
    expect(p).toMatchObject({ action: "reverify" });
    expect(p.kind === "event" && p.users.sort()).toEqual([U, V].sort());
  });
  it("a Sandbox purchase never reaches the Premium gate", () => {
    expect(planWebhook(ev("INITIAL_PURCHASE", { environment: "SANDBOX" }))).toMatchObject({ action: "ignore_sandbox", environment: "sandbox" });
  });
  it("events without a known environment are ignored", () => {
    expect(planWebhook(ev("RENEWAL", { environment: undefined }))).toMatchObject({ action: "ignore_sandbox" });
  });
  it("TEST and unrelated types are recorded but not acted on", () => {
    expect(planWebhook(ev("TEST"))).toMatchObject({ action: "ignore_type" });
  });
  it("RevenueCat anonymous ids are never treated as accounts", () => {
    expect(planWebhook(ev("RENEWAL", { app_user_id: "$RCAnonymousID:abc" }))).toMatchObject({ users: [] });
  });
  it("malformed payloads are invalid", () => {
    expect(planWebhook({})).toEqual({ kind: "invalid" });
    expect(planWebhook({ event: { type: "RENEWAL" } })).toEqual({ kind: "invalid" });
  });
});
