import { describe, expect, it } from "vitest";
import { canPurchaseSandbox } from "@/features/billing/constants";
describe("checkout controls", () => {
  it("a browser reporting Sandbox cannot authorize its own checkout", () => { expect(canPurchaseSandbox(true, true, false, false)).toBe(false); });
  it("production charges remain off even with test permission", () => { expect(canPurchaseSandbox(true, false, false, false, true)).toBe(false); });
  it("requires both server permission and verified access in a segregated test context", () => { expect(canPurchaseSandbox(true, true, false, false, true)).toBe(true); expect(canPurchaseSandbox(false, true, false, false, true)).toBe(false); });
  it("blocks duplicate subscriptions and concurrent checkout", () => { expect(canPurchaseSandbox(true, true, true, false, true)).toBe(false); expect(canPurchaseSandbox(true, true, false, true, true)).toBe(false); });
});
