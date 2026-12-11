import { z } from "zod";

export type BillingEnvironment = "production" | "sandbox";
const activeSchema = z.object({ entitlement_id: z.string(), expires_at: z.number().nullable() });
const subscriptionSchema = z.object({
  environment: z.enum(["production", "sandbox"]), gives_access: z.boolean(),
  current_period_ends_at: z.number().nullable(), ends_at: z.number().nullable(),
  entitlements: z.object({ items: z.array(z.object({ id: z.string() })), next_page: z.string().nullable().optional() }),
  management_url: z.string().nullable().optional(),
  store: z.string().optional(),
});

/** Test purchases made through the phone stores (App Store review, TestFlight, Play testers). Web sandbox never counts. */
const STORE_SANDBOX_STORES = new Set(["app_store", "play_store"]);
export type VerifiedEnvironment = BillingEnvironment | "store_sandbox";

/** Only URLs supplied by the authenticated provider, never a browser input. */
export function safeManagementUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value.trim());
    return url.protocol === "https:" && !url.username && !url.password && (!url.port || url.port === "443") ? url.href : null;
  } catch { return null; }
}

/** REST v2 active_entitlements alone has no environment: corroborate with subscriptions. */
export function verifySubscriptionEvidence(activeBody: unknown[], subscriptionBody: unknown[], entitlementId: string, now: number, environment: BillingEnvironment, allowStoreSandbox = false) {
  const active = activeBody.map((item) => activeSchema.parse(item)).find((item) => item.entitlement_id === entitlementId && (item.expires_at === null || item.expires_at > now));
  const subscriptions = subscriptionBody.map((item) => subscriptionSchema.parse(item));
  if (subscriptions.some((item) => item.entitlements.next_page)) throw new Error("billing_evidence_incomplete");
  const candidates = subscriptions.filter((item) => item.gives_access && item.entitlements.items.some((ent) => ent.id === entitlementId) && (item.ends_at === null || item.ends_at > now));
  const exact = candidates.find((item) => item.environment === environment);
  // Store reviewers and testers pay in the store's sandbox: accept it only when the provider says the purchase came from a phone store.
  const storeTest = allowStoreSandbox && !exact ? candidates.find((item) => item.environment === "sandbox" && STORE_SANDBOX_STORES.has(item.store ?? "")) : undefined;
  const match = exact ?? storeTest;
  const verifiedEnvironment: VerifiedEnvironment = storeTest ? "store_sandbox" : environment;
  if (active && !match) throw new Error(candidates.length ? "billing_environment_mismatch" : "billing_evidence_incomplete");
  if (!active && match) throw new Error("billing_evidence_incomplete");
  if (!active || !match) return { premium: false, expiresAt: null, managementUrl: null, environment: environment as VerifiedEnvironment };
  const dates = [active.expires_at, match.ends_at].filter((date): date is number => date !== null);
  const expiry = dates.length ? Math.min(...dates) : null;
  return { premium: true, expiresAt: expiry === null ? null : new Date(expiry).toISOString(), managementUrl: safeManagementUrl(match.management_url), environment: verifiedEnvironment };
}
