/** Jolly mascot protocol (self-hosted scene in public/scenes/jolly.html, written by JoyGather). */
import { isFromSceneFrame } from "./spline-protocol";
import type { WeSnapshot } from "@/features/elephant/rules";

export const JOLLY_URL = "/scenes/jolly.html";
export const JOLLY_ANIMATIONS = ["wave", "giftOpen", "steal", "sad", "dance", "victory"] as const;
export type JollyAnimation = (typeof JOLLY_ANIMATIONS)[number];

let nextId = 0;
export const jollyPlay = (name: JollyAnimation, id = `j-${++nextId}`) => ({ channel: "joygather" as const, type: "play" as const, name, id });
export const jollyReset = (id = `j-${++nextId}`) => ({ channel: "joygather" as const, type: "reset" as const, id });
export const jollyHello = () => ({ channel: "joygather" as const, type: "hello" as const });
export type JollyOutgoing = ReturnType<typeof jollyPlay> | ReturnType<typeof jollyReset> | ReturnType<typeof jollyHello>;

export type JollyIncoming =
  | { kind: "ready"; animations: string[]; missing: string[] }
  | { kind: "animationStart" | "animationEnd"; animation: JollyAnimation; id: string | null }
  | { kind: "reset"; id: string | null }
  | { kind: "rejected"; id: string | null; reason: string };

const strs = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);

/** Exact origin (our own site) + our iframe + channel 'joygather' only. */
export function parseJollyMessage(e: { origin: string; source: unknown; data: unknown }, frameWindow: unknown, origin: string = typeof window === "undefined" ? "" : window.location.origin): JollyIncoming | null {
  if (!origin || e.origin !== origin || !isFromSceneFrame(e.source, frameWindow)) return null;
  const d = e.data;
  if (typeof d !== "object" || d === null) return null;
  const r = d as Record<string, unknown>;
  if (r["channel"] !== "joygather") return null;
  const id = typeof r["id"] === "string" || typeof r["id"] === "number" ? String(r["id"]) : null;
  switch (r["event"]) {
    case "ready": return { kind: "ready", animations: strs(r["animations"]), missing: strs(r["missing"]) };
    case "animationStart":
    case "animationEnd": {
      const name = r["name"];
      if (typeof name !== "string" || !(JOLLY_ANIMATIONS as readonly string[]).includes(name)) return null;
      return { kind: r["event"], animation: name as JollyAnimation, id };
    }
    case "reset": return { kind: "reset", id };
    case "rejected": return { kind: "rejected", id, reason: typeof r["reason"] === "string" ? r["reason"] : "rejected" };
    default: return null;
  }
}

/** Maps two server snapshots to at most one reaction. Pure: never touches game state. */
export function jollyReaction(prev: WeSnapshot | null, next: WeSnapshot): JollyAnimation | null {
  if (!prev || prev.game.id !== next.game.id) return null;
  if (prev.game.status !== "finished" && next.game.status === "finished") return "victory";
  const count = (s: WeSnapshot, f: (g: WeSnapshot["gifts"][number]) => boolean) => s.gifts.filter(f).length;
  if (count(next, (g) => g.status === "locked") > count(prev, (g) => g.status === "locked")) return "dance";
  const steals = (s: WeSnapshot) => s.gifts.reduce((n, g) => n + g.steal_count, 0);
  if (steals(next) > steals(prev)) return "steal";
  if (count(next, (g) => g.status !== "closed") > count(prev, (g) => g.status !== "closed")) return "giftOpen";
  if (next.players.length > prev.players.length) return "wave";
  return null;
}
