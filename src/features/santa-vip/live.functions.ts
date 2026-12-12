import { createServerFn } from "@tanstack/react-start";
import { setResponseHeader } from "@tanstack/react-start/server";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

/**
 * Santa en vivo (LiveAvatar by HeyGen).
 * The API key (LIVEAVATAR_API_KEY) never leaves the server: the TV only gets a one-session token.
 *
 * 1) Preferred: the ElevenLabs voice agent imported in LiveAvatar («Santa Claus — Fiesta EVLT 19 dic»,
 *    ElevenLabs agent agent_4301m9mvnkz9e0hba6epk6mp3pdf) on the Santa avatar. Its prompt, voice
 *    (Jerry B. Santa), languages and the private awards knowledge base live in ElevenLabs.
 *    LiveAvatar turns this into a LITE session (1 credit a minute). Per-session language or
 *    persona overrides are rejected for ElevenLabs agents, so none are sent.
 * 2) Fallback (if that voice agent is missing): FULL mode with LiveAvatar's own LLM and voice,
 *    looked up by name: avatar «Santa…» (custom, ACTIVE), voice «Santa», context «Santa VIP…».
 * Each session is capped at 20 minutes (the plan limit).
 */

const API = "https://api.liveavatar.com";
// LiveAvatar caps a session at 1200 s on this plan.
const MAX_SESSION_SECONDS = 20 * 60;
const SANTA_AVATAR_ID = "c5f8220e-ffad-4899-bb8b-74c20d822d14";
const SANTA_ELEVENLABS_AGENT_ID = "agent_4301m9mvnkz9e0hba6epk6mp3pdf";

type Item = { id: string; name?: string | null; status?: string; type?: string; language?: string };
type TokenResponse = { data?: { session_id: string; session_token: string } };

async function call<T>(key: string, path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    ...init,
    headers: { "X-API-KEY": key, "Content-Type": "application/json", ...(init?.headers ?? {}) },
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) {
    // Log LiveAvatar's own reason (never the key) so a failed start can be diagnosed.
    const detail = await res.text().catch(() => "");
    console.warn("[santa-live]", init?.method ?? "GET", path, res.status, detail.slice(0, 500));
    throw new Error(`liveavatar_${res.status}`);
  }
  return (await res.json()) as T;
}

async function listAll(key: string, path: string): Promise<Item[]> {
  const out: Item[] = [];
  for (let page = 1; page <= 10; page++) {
    const sep = path.includes("?") ? "&" : "?";
    const body = await call<{ data?: { results?: Item[]; next?: string | null } }>(
      key,
      `${path}${sep}page=${page}&page_size=100`,
    );
    out.push(...(body.data?.results ?? []));
    if (!body.data?.next) break;
  }
  return out;
}

const isSanta = (s?: string | null) => /santa/i.test(s ?? "");

/** Every object in a JSON body (the voice agent list shape is not pinned down, so search it all). */
function objectsIn(node: unknown, out: Record<string, unknown>[] = []): Record<string, unknown>[] {
  if (Array.isArray(node)) node.forEach((n) => objectsIn(n, out));
  else if (node && typeof node === "object") {
    out.push(node as Record<string, unknown>);
    Object.values(node).forEach((v) => objectsIn(v, out));
  }
  return out;
}

/** The imported ElevenLabs voice agent for Santa, or null. */
async function findSantaVoiceAgent(key: string): Promise<string | null> {
  const body = await call<unknown>(key, "/v1/voice_agents");
  const agents = objectsIn(body).filter((o) => typeof o["id"] === "string");
  const hit =
    agents.find((o) => JSON.stringify(o).includes(SANTA_ELEVENLABS_AGENT_ID)) ??
    agents.find((o) => isSanta(typeof o["name"] === "string" ? o["name"] : null));
  return hit ? (hit["id"] as string) : null;
}

async function voiceAgentToken(key: string, voiceAgentId: string): Promise<TokenResponse | null> {
  const request = (extra: Record<string, unknown>) =>
    call<TokenResponse>(key, "/v1/sessions/token", {
      method: "POST",
      body: JSON.stringify({
        // No mode: LiveAvatar derives it from the voice agent (an ElevenLabs agent rejects FULL).
        avatar_id: SANTA_AVATAR_ID,
        voice_agent: { id: voiceAgentId },
        ...extra,
      }),
    });
  // Try with the 20-minute cap first; if LiveAvatar rejects the extra field, ask without it.
  const capped = await request({ max_session_duration: MAX_SESSION_SECONDS }).catch(() => null);
  if (capped?.data?.session_token) return capped;
  const plain = await request({}).catch(() => null);
  return plain?.data?.session_token ? plain : null;
}

async function isAdmin(supabase: { from: (t: string) => unknown }, userId: string) {
  const q = supabase.from("user_roles") as {
    select: (c: string) => {
      eq: (c: string, v: string) => Promise<{ data: { role: string }[] | null }>;
    };
  };
  const { data } = await q.select("role").eq("user_id", userId);
  return (data ?? []).some((r) => r.role === "admin");
}

export type SantaLiveStart =
  | { ok: true; token: string; sessionId: string }
  | { ok: false; error: "forbidden" | "not_configured" | "avatar_not_ready" | "unavailable" };

export const startSantaLive = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<SantaLiveStart> => {
    setResponseHeader("Cache-Control", "private, no-store");
    if (!(await isAdmin(context.supabase as never, context.userId)))
      return { ok: false, error: "forbidden" };
    const key = process.env["LIVEAVATAR_API_KEY"];
    if (!key) return { ok: false, error: "not_configured" };
    try {
      // 1) ElevenLabs Santa (preferred).
      const voiceAgentId = await findSantaVoiceAgent(key).catch((e) => {
        console.warn("[santa-live] voice agents", e instanceof Error ? e.message : "unknown");
        return null;
      });
      if (voiceAgentId) {
        const token = await voiceAgentToken(key, voiceAgentId);
        if (token?.data?.session_token) {
          return { ok: true, token: token.data.session_token, sessionId: token.data.session_id };
        }
        console.warn("[santa-live] voice agent token failed, falling back to LiveAvatar persona");
      }

      // 2) Fallback: LiveAvatar's own persona.
      const [avatars, voices, contexts, languages] = await Promise.all([
        listAll(key, "/v1/avatars"),
        listAll(key, "/v1/voices?voice_type=public"),
        listAll(key, "/v1/contexts"),
        call<{ data?: { code: string }[] }>(key, "/v1/languages").catch(() => ({ data: [] })),
      ]);
      const active = avatars.filter((a) => a.status === "ACTIVE");
      const avatar = active.find((a) => isSanta(a.name)) ?? active[0];
      if (!avatar) return { ok: false, error: "avatar_not_ready" };
      const voice =
        voices.find((v) => (v.name ?? "").trim().toLowerCase() === "santa") ??
        voices.find((v) => isSanta(v.name));
      const persona = contexts.find((c) => /^santa vip/i.test(c.name ?? ""));
      const codes = (languages.data ?? []).map((l) => l.code);
      const language = codes.find((c) => c === "es") ?? codes.find((c) => /^es/i.test(c)) ?? "es";

      const token = await call<TokenResponse>(key, "/v1/sessions/token", {
        method: "POST",
        body: JSON.stringify({
          mode: "FULL",
          avatar_id: avatar.id,
          video_settings: { quality: "high" },
          max_session_duration: MAX_SESSION_SECONDS,
          avatar_persona: {
            ...(voice ? { voice_id: voice.id } : {}),
            ...(persona ? { context_id: persona.id } : {}),
            language,
          },
        }),
      });
      if (!token.data?.session_token) return { ok: false, error: "unavailable" };
      return { ok: true, token: token.data.session_token, sessionId: token.data.session_id };
    } catch (e) {
      console.warn("[santa-live] start failed", e instanceof Error ? e.message : "unknown");
      return { ok: false, error: "unavailable" };
    }
  });

/** Safety net: stops a session server-side (the TV also stops its own session when the scene changes). */
export const stopSantaLive = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ sessionId: z.string().uuid() }).parse(input))
  .handler(async ({ context, data }) => {
    setResponseHeader("Cache-Control", "private, no-store");
    if (!(await isAdmin(context.supabase as never, context.userId))) return { ok: false };
    const key = process.env["LIVEAVATAR_API_KEY"];
    if (!key) return { ok: false };
    await call(key, "/v1/sessions/stop", {
      method: "POST",
      body: JSON.stringify({ session_id: data.sessionId, reason: "USER_CLOSED" }),
    }).catch(() => undefined);
    return { ok: true };
  });
