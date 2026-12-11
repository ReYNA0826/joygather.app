import { createFileRoute } from "@tanstack/react-router";
import { authorizationMatches, planWebhook } from "@/features/billing/webhook";

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });

// Public endpoint for RevenueCat. Caller proven by the shared Authorization secret; returns no private data.
export const Route = createFileRoute("/api/public/revenuecat-webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        if (!authorizationMatches(request.headers.get("authorization"), process.env["REVENUECAT_WEBHOOK_AUTH"])) return json({ error: "unauthorized" }, 401);
        const text = await request.text();
        if (text.length > 64_000) return json({ error: "too_large" }, 413);
        let body: unknown; try { body = JSON.parse(text); } catch { return json({ error: "invalid" }, 400); }
        const plan = planWebhook(body);
        if (plan.kind === "invalid") return json({ error: "invalid" }, 400);
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { error: insertError } = await supabaseAdmin.from("billing_webhook_events").insert({
          event_id: plan.id, event_type: plan.type, environment: plan.environment, app_user_id: plan.appUserId,
        });
        if (insertError) {
          if (insertError.code === "23505") return json({ ok: true, duplicate: true });
          console.warn("[billing-webhook] store failed", insertError.code); return json({ error: "unavailable" }, 500);
        }
        let outcome: string = plan.action;
        if (plan.action === "reverify") {
          const key = process.env["REVENUECAT_SECRET_API_KEY"];
          if (!key) outcome = "no_secret";
          else {
            const { verifyAndStore } = await import("@/lib/billing.server");
            const results = await Promise.allSettled(plan.users.map((u) => verifyAndStore(u, key, supabaseAdmin as never)));
            const failed = results.filter((r) => r.status === "rejected").length;
            outcome = failed ? `reverify_failed_${failed}` : `reverified_${results.length}`;
            if (failed) {
              // Let RevenueCat retry: forget the event so the retry is processed instead of treated as duplicate.
              await supabaseAdmin.from("billing_webhook_events").delete().eq("event_id", plan.id);
              return json({ error: "retry" }, 503);
            }
          }
        }
        await supabaseAdmin.from("billing_webhook_events").update({ processed_at: new Date().toISOString(), outcome }).eq("event_id", plan.id);
        return json({ ok: true });
      },
    },
  },
});
