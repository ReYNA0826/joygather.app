import { createServerFn } from "@tanstack/react-start";
import { setResponseHeader } from "@tanstack/react-start/server";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { itineraryInput } from "./schema";

export const generateItinerary = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => itineraryInput.parse(input))
  .handler(async ({ context, data }) => {
    setResponseHeader("Cache-Control", "private, no-store");
    const { data: host, error: hostError } = await context.supabase.rpc("is_celebration_host", { _celebration_id: data.celebrationId, _uid: context.userId });
    if (hostError || !host) return { ok: false as const, error: "forbidden" as const };
    const { data: celebration, error } = await context.supabase.from("celebrations")
      .select("celebration_type,expected_guests,location_kind").eq("id", data.celebrationId).single();
    if (error || !celebration) return { ok: false as const, error: "forbidden" as const };
    // Never send guest records, addresses, tokens or contact details to the model.
    // One Joy AI credit per generation (Free 3 / Premium 30 a month); refunded by the server when nothing usable came back.
    const { data: creditId, error: creditError } = await context.supabase.rpc("ai_take_credit", { _feature: "itinerary" });
    if (creditError) return { ok: false as const, error: "unavailable" as const };
    if (!creditId) return { ok: false as const, error: "no_credits" as const };
    const { generatePlan } = await import("./generate.server");
    let result: Awaited<ReturnType<typeof generatePlan>>;
    try {
      result = await generatePlan(data.description, data.minutes, data.language, { type: celebration.celebration_type, guests: celebration.expected_guests, location: celebration.location_kind });
    } catch { result = { ok: false as const, error: "unavailable" as const }; }
    if (!result.ok) {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      await supabaseAdmin.rpc("ai_refund_credit", { _id: creditId, _user: context.userId });
    }
    return result;
  });
export const getAiCredits = createServerFn({ method: "GET" }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  setResponseHeader("Cache-Control", "private, no-store");
  const { data, error } = await context.supabase.rpc("ai_credit_status");
  if (error || !data) return null;
  return data as { limit: number; used: number; resets_at: string };
});
