import { z } from "zod";
import { verifySubscriptionEvidence } from "@/features/billing/verification";

const listSchema = z.object({ items: z.array(z.unknown()), next_page: z.string().nullable().optional() });
const projectSchema = z.object({ id: z.string(), name: z.string() });
const entitlementSchema = z.object({ id: z.string(), lookup_key: z.string() });
const providerErrorSchema = z.object({ type: z.string().optional(), code: z.union([z.string(), z.number()]).optional(), message: z.string().optional() });

/** Caller identity comes from validated auth. No raw provider responses/credentials in logs. */
export async function fetchVerifiedSubscription(userId: string, key: string) {
  async function request(path: string) {
    return fetch(`https://api.revenuecat.com${path}`, {
      headers: { Authorization: `Bearer ${key}`, Accept: "application/json", "User-Agent": "Mozilla/5.0 JoyGather/1.0" },
      signal: AbortSignal.timeout(10_000), redirect: "manual",
    });
  }
  async function list(path: string): Promise<unknown[]> {
    const items: unknown[] = [];
    let next: string | null = path;
    for (let page = 0; next && page < 10; page++) {
      if (!next.startsWith("/v2/")) throw new Error("billing_invalid_pagination");
      const response = await request(next);
      if (!response.ok) {
        const parsed = providerErrorSchema.safeParse(await response.json().catch(() => null));
        const detail = parsed.success ? parsed.data : {};
        console.warn("[billing] v2 request rejected", { status: response.status });
        void detail;
        throw new Error("billing_verification_unavailable");
      }
      const data = listSchema.parse(await response.json()); items.push(...data.items); next = data.next_page ?? null;
    }
    if (next) throw new Error("billing_pagination_incomplete");
    return items;
  }
  // The configured secret is API v2: do not probe the legacy v1 endpoint.
  const projects = (await list("/v2/projects?limit=100")).map((p) => projectSchema.parse(p)).filter((p) => p.name === "JoyGather");
  if (projects.length !== 1 || !projects[0]) throw new Error("billing_project_unavailable");
  const base = `/v2/projects/${encodeURIComponent(projects[0].id)}`;
  const entitlements = (await list(`${base}/entitlements?limit=100`)).map((e) => entitlementSchema.parse(e));
  const ent = entitlements.find((e) => e.lookup_key === "joygather_premium");
  if (!ent) throw new Error("billing_entitlement_unavailable");
  const customer = `${base}/customers/${encodeURIComponent(userId)}`;
  const active = await list(`${customer}/active_entitlements?limit=100`);
  // Read both environments and check explicit provider evidence; never infer from the client host/key.
  const subscriptions = await list(`${customer}/subscriptions?limit=100`);
  // Store test purchases (App Store review, TestFlight, Play testers) count unless STORE_SANDBOX_PREMIUM=false.
  return verifySubscriptionEvidence(active, subscriptions, ent.id, Date.now(), "production", process.env["STORE_SANDBOX_PREMIUM"] !== "false");
}

type EntitlementWriter = { from: (table: "billing_entitlements") => { upsert: (row: Record<string, unknown>) => PromiseLike<{ error: { code?: string } | null }> } };

/** Re-reads RevenueCat and writes the DB gate. Premium is stored for production evidence, or for a phone-store test purchase (environment "store_sandbox"). */
export async function verifyAndStore(userId: string, key: string, admin: EntitlementWriter, now = Date.now(), fetcher = fetchVerifiedSubscription) {
  const { environment, ...verified } = await fetcher(userId, key);
  const { error } = await admin.from("billing_entitlements").upsert({
    user_id: userId, premium: verified.premium, expires_at: verified.expiresAt, environment: environment ?? "production",
    management_url: verified.managementUrl, verified_at: new Date(now).toISOString(), valid_until: new Date(now + 120_000).toISOString(),
  });
  if (error) { console.warn("[billing] cache write unavailable", error.code); throw new Error("billing_cache_unavailable"); }
  return verified;
}
