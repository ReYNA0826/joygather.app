/**
 * Jolly AI (robot mascot) protocol. Self-hosted scene in public/scenes/jolly-ai.html, written by JoyGather.
 * The scene only shows a mood: voice and conversation live elsewhere and tell it which state to show.
 */
import { isFromSceneFrame } from "./spline-protocol";

export const JOLLY_AI_URL = "/scenes/jolly-ai.html";
/** Stay until another state arrives. */
export const JOLLY_AI_LOOPS = ["idle", "listening", "thinking", "speaking", "helping"] as const;
/** Play once, then the scene returns to the last loop state on its own. */
export const JOLLY_AI_ONE_SHOTS = [
  "blink",
  "greeting",
  "excited",
  "celebrating",
  "farewell",
] as const;
export const JOLLY_AI_STATES = [...JOLLY_AI_LOOPS, ...JOLLY_AI_ONE_SHOTS] as const;
export type JollyAiState = (typeof JOLLY_AI_STATES)[number];

export const isJollyAiState = (v: unknown): v is JollyAiState =>
  typeof v === "string" && (JOLLY_AI_STATES as readonly string[]).includes(v);
export const isJollyAiLoop = (s: JollyAiState) => (JOLLY_AI_LOOPS as readonly string[]).includes(s);

let nextId = 0;
const C = "joygather" as const;
export const jollyAiState = (name: JollyAiState, id = `ja-${++nextId}`) => ({
  channel: C,
  type: "state" as const,
  name,
  id,
});
/** Show or hide the Christmas accessories group ("Festive" in the scene). */
export const jollyAiFestive = (on: boolean) => ({ channel: C, type: "festive" as const, on });
/** Voice loudness 0–1 for the mouth light while speaking; comes from the real audio, never from the scene. */
export const jollyAiLevel = (value: number) => ({
  channel: C,
  type: "level" as const,
  value: Math.min(1, Math.max(0, Number.isFinite(value) ? value : 0)),
});
export const jollyAiHello = () => ({ channel: C, type: "hello" as const });
export type JollyAiOutgoing =
  | ReturnType<typeof jollyAiState>
  | ReturnType<typeof jollyAiFestive>
  | ReturnType<typeof jollyAiLevel>
  | ReturnType<typeof jollyAiHello>;

export type JollyAiIncoming =
  | { kind: "ready"; states: string[]; missing: string[] }
  | { kind: "stateStart" | "stateEnd"; state: JollyAiState; id: string | null }
  | { kind: "rejected"; id: string | null; reason: string };

const strs = (v: unknown) =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];

/** Exact origin (our own site) + our iframe + channel 'joygather' only. */
export function parseJollyAiMessage(
  e: { origin: string; source: unknown; data: unknown },
  frameWindow: unknown,
  origin: string = typeof window === "undefined" ? "" : window.location.origin,
): JollyAiIncoming | null {
  if (!origin || e.origin !== origin || !isFromSceneFrame(e.source, frameWindow)) return null;
  const d = e.data;
  if (typeof d !== "object" || d === null) return null;
  const r = d as Record<string, unknown>;
  if (r["channel"] !== C) return null;
  const id = typeof r["id"] === "string" || typeof r["id"] === "number" ? String(r["id"]) : null;
  switch (r["event"]) {
    case "ready":
      return { kind: "ready", states: strs(r["states"]), missing: strs(r["missing"]) };
    case "stateStart":
    case "stateEnd":
      return isJollyAiState(r["name"]) ? { kind: r["event"], state: r["name"], id } : null;
    case "rejected":
      return {
        kind: "rejected",
        id,
        reason: typeof r["reason"] === "string" ? r["reason"] : "rejected",
      };
    default:
      return null;
  }
}
