import { z } from "zod";

/** Event types that may change access: each one triggers a fresh REST v2 verification. */
export const ACCESS_EVENTS = new Set([
  "INITIAL_PURCHASE", "RENEWAL", "CANCELLATION", "UNCANCELLATION", "EXPIRATION", "BILLING_ISSUE",
  "PRODUCT_CHANGE", "SUBSCRIPTION_PAUSED", "SUBSCRIPTION_EXTENDED", "TRANSFER", "REFUND", "REFUND_REVERSED", "TEMPORARY_ENTITLEMENT_GRANT",
]);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const eventSchema = z.object({
  event: z.object({
    id: z.string().min(1).max(200),
    type: z.string().min(1).max(60),
    environment: z.string().max(20).optional(),
    app_user_id: z.string().max(200).nullish(),
    original_app_user_id: z.string().max(200).nullish(),
    aliases: z.array(z.string().max(200)).max(50).nullish(),
    transferred_from: z.array(z.string().max(200)).max(50).nullish(),
    transferred_to: z.array(z.string().max(200)).max(50).nullish(),
  }).passthrough(),
}).passthrough();

/** Constant-time comparison of the Authorization header with the shared secret. */
export function authorizationMatches(header: string | null, secret: string | undefined): boolean {
  if (!secret || header === null) return false;
  const enc = new TextEncoder();
  const a = enc.encode(header); const b = enc.encode(secret); const c = enc.encode(`Bearer ${secret}`);
  const eq = (x: Uint8Array, y: Uint8Array) => { let diff = x.length ^ y.length; for (let i = 0; i < Math.max(x.length, y.length); i++) diff |= (x[i] ?? 0) ^ (y[i] ?? 0); return diff === 0; };
  const r1 = eq(a, b); const r2 = eq(a, c);
  return r1 || r2;
}

export type WebhookPlan =
  | { kind: "invalid" }
  | { kind: "event"; id: string; type: string; environment: "production" | "sandbox" | "unknown"; appUserId: string | null; action: "ignore_sandbox" | "ignore_type" | "reverify"; users: string[] };

/** Pure decision: which Supabase users to re-verify. Sandbox events never touch Premium. */
export function planWebhook(body: unknown): WebhookPlan {
  const parsed = eventSchema.safeParse(body);
  if (!parsed.success) return { kind: "invalid" };
  const e = parsed.data.event;
  const environment: "production" | "sandbox" | "unknown" = e.environment === "PRODUCTION" ? "production" : e.environment === "SANDBOX" ? "sandbox" : "unknown";
  const ids = [e.app_user_id, e.original_app_user_id, ...(e.aliases ?? []), ...(e.transferred_from ?? []), ...(e.transferred_to ?? [])];
  const users = [...new Set(ids.filter((v): v is string => typeof v === "string" && UUID.test(v)).map((v) => v.toLowerCase()))].slice(0, 10);
  const base = { kind: "event" as const, id: e.id, type: e.type, environment, appUserId: e.app_user_id ?? null, users };
  if (environment !== "production") return { ...base, action: "ignore_sandbox" };
  if (!ACCESS_EVENTS.has(e.type)) return { ...base, action: "ignore_type" };
  return { ...base, action: "reverify" };
}
