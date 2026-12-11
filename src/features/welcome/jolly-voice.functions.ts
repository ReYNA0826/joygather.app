import { createServerFn } from "@tanstack/react-start";
import { setResponseHeader } from "@tanstack/react-start/server";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

/** The private ElevenLabs agent that speaks as Jolly (3 min max per conversation, set on the agent). */
export const JOLLY_AGENT_ID = "agent_9601m9jny1p7e3mtfx9t9enea4e9";

export type JollyVoiceStart =
  | { ok: true; sessionId: string; signedUrl: string; firstName: string; used: number; limit: number }
  | { ok: false; error: "no_minutes"; used: number; limit: number; resetsAt: string }
  | { ok: false; error: "not_configured" | "unavailable" };

type Take = { ok: boolean; id?: string; used: number; limit: number; resets_at: string };

// Takes today's voice allowance first (Free 1 / Premium 5 conversations of up to 3 minutes),
// then asks ElevenLabs for a one-time signed URL. The API key never leaves the server.
// Only the user's first name goes to ElevenLabs; nothing else about them.
export const startJollyVoice = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<JollyVoiceStart> => {
    setResponseHeader("Cache-Control", "private, no-store");
    const key = process.env["ELEVENLABS_API_KEY"];
    if (!key) return { ok: false, error: "not_configured" };

    // Re-check Premium with RevenueCat first: the allowance only trusts a fresh verification,
    // so a Premium user would otherwise get the free daily limit once the last check is stale.
    const rcKey = process.env["REVENUECAT_SECRET_API_KEY"];
    if (rcKey) {
      try {
        const { verifyAndStore } = await import("@/lib/billing.server");
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        await verifyAndStore(context.userId, rcKey, supabaseAdmin as never, Date.now());
      } catch {
        console.warn("[jolly-voice] billing check unavailable");
      }
    }

    const { data, error } = await context.supabase.rpc("jolly_voice_take");
    if (error || !data) return { ok: false, error: "unavailable" };
    const take = data as Take;
    if (!take.ok || !take.id)
      return {
        ok: false,
        error: "no_minutes",
        used: take.used,
        limit: take.limit,
        resetsAt: take.resets_at,
      };

    const refund = async () => {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      await supabaseAdmin.rpc("jolly_voice_refund", {
        _id: take.id as string,
        _user: context.userId,
      });
    };

    let signedUrl: string | null = null;
    try {
      const res = await fetch(
        `https://api.elevenlabs.io/v1/convai/conversation/get-signed-url?agent_id=${JOLLY_AGENT_ID}`,
        { headers: { "xi-api-key": key }, signal: AbortSignal.timeout(8000) },
      );
      if (res.ok) {
        const body = (await res.json()) as { signed_url?: unknown };
        if (typeof body.signed_url === "string" && body.signed_url.startsWith("wss://"))
          signedUrl = body.signed_url;
      } else console.warn("[jolly-voice] signed url refused", res.status);
    } catch {
      console.warn("[jolly-voice] signed url unavailable");
    }
    if (!signedUrl) {
      await refund();
      return { ok: false, error: "unavailable" };
    }

    const { data: profile } = await context.supabase
      .from("profiles")
      .select("display_name")
      .eq("id", context.userId)
      .maybeSingle();
    const firstName = (profile?.display_name ?? "").trim().split(/\s+/)[0]?.slice(0, 40) ?? "";
    return { ok: true, sessionId: take.id, signedUrl, firstName, used: take.used, limit: take.limit };
  });

// The browser calls this when the conversation never really happened (it could not connect,
// or it ended before Jolly said anything), so a failed attempt does not use up today's allowance.
// The refund only works for the caller's own session from the last 5 minutes.
export const cancelJollyVoice = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ sessionId: z.string().uuid(), stage: z.enum(["connect", "silent"]) }).parse(input))
  .handler(async ({ context, data }) => {
    setResponseHeader("Cache-Control", "private, no-store");
    console.warn(`[jolly-voice] conversation not completed (${data.stage}); allowance returned`);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await supabaseAdmin.rpc("jolly_voice_refund", { _id: data.sessionId, _user: context.userId });
    return { ok: true };
  });
