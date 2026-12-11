import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { setResponseHeader } from "@tanstack/react-start/server";
import { z } from "zod";

// RevenueCat Web Billing public key: meant for browsers, kept in project secrets so it can rotate without code changes.
export const getBillingConfig = createServerFn({ method: "GET" }).handler(async () => {
  setResponseHeader("Cache-Control", "no-store");
  const apiKey = process.env["REVENUECAT_WEB_API_KEY"] ?? "";
  // Public SDK keys of the store apps (appl_… / goog_…). Store purchases stay off until the owner
  // sets NATIVE_PURCHASES_ENABLED=true: real charges need her go-ahead.
  const ios = process.env["REVENUECAT_IOS_API_KEY"] ?? "";
  const android = process.env["REVENUECAT_ANDROID_API_KEY"] ?? "";
  return {
    apiKey: apiKey.length > 0 ? apiKey : null,
    sandboxAllowed: false,
    nativeKeys: { ios: ios.length > 0 ? ios : null, android: android.length > 0 ? android : null },
    nativePurchases: process.env["NATIVE_PURCHASES_ENABLED"] === "true",
  };
});


export const refreshBilling = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ force: z.boolean().optional() }).parse(input))
  .handler(async ({ context, data }) => {
    setResponseHeader("Cache-Control", "private, no-store");
    const now = Date.now();
    // Legacy rows have no environment provenance: do not reuse them as verification evidence.
    // Every refresh (including manual restore) re-reads the provider; only verified production writes the DB gate.
    void data;
    const key = process.env["REVENUECAT_SECRET_API_KEY"];
    if (!key) { console.warn("[billing] secret not configured"); return { verified: false, premium: false, expiresAt: null, managementUrl: null }; }
    try {
      const { verifyAndStore } = await import("./billing.server");
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const verified = await verifyAndStore(context.userId, key, supabaseAdmin as never, now);
      return { verified: true, ...verified };
    } catch (error) {
      const reason = error instanceof Error && error.message === "billing_environment_mismatch" ? "environmentMismatch" : "unavailable";
      console.warn("[billing] verification unavailable");
      return { verified: false, premium: false, expiresAt: null, managementUrl: null, reason };
    }
  });
