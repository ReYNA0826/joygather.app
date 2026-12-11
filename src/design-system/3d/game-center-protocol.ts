/** Game Center scene protocol (second adapter; the gift box protocol in spline-protocol.ts is unchanged). */
import { SPLINE_ORIGIN, isFromSceneFrame } from "./spline-protocol";

/** The scene page is served by this site, so replies must come from our own origin. */
const selfOrigin = () => (typeof window === "undefined" ? SPLINE_ORIGIN : window.location.origin);

/** Self-hosted page (public/scenes) that runs the exported scene plus our controller; the public viewer cannot run custom code. */
export const GAME_CENTER_URL = "/scenes/game-center.html";

export const GC_COMPONENTS = [
  "MagicGiftBox", "JollyElephant", "MagicDice", "MagicWheel", "MagicPowerCards", "GoldenShield",
  "MysteryDoors", "MagicBuzzer", "GoldenGift", "FrozenGift", "JoyTrophy", "JoyCoins",
] as const;
export type GcComponent = (typeof GC_COMPONENTS)[number];
export const GC_SIMPLE = ["giftbox", "buzzer", "shield", "trophy", "coins", "elephant", "cards", "goldengift", "frozen"] as const;
export const WHEEL_COLORS = ["red", "white", "green", "gold", "red", "white", "green", "gold"] as const;

export type GcCommand =
  | { type: "dice"; payload: { value: number } }
  | { type: "wheel"; payload: { segment: number } }
  | { type: "doors"; payload: { door: number } }
  | { type: (typeof GC_SIMPLE)[number] }
  | { type: "show"; payload: { component: GcComponent } }
  | { type: "overview" }
  | { type: "reset" }
  | { type: "hello" };

export interface GcOutgoing { channel: "joygather"; type: string; seq?: number; id: string; payload?: Record<string, unknown> }

const intIn = (v: number, lo: number, hi: number) => Number.isInteger(v) && v >= lo && v <= hi;

/** Throws on an invalid payload so nothing malformed is ever sent. */
export function validateCommand(c: GcCommand): void {
  if (c.type === "dice" && !intIn(c.payload.value, 1, 6)) throw new Error("dice value must be 1..6");
  if (c.type === "wheel" && !intIn(c.payload.segment, 0, 7)) throw new Error("wheel segment must be 0..7");
  if (c.type === "doors" && !intIn(c.payload.door, 1, 3)) throw new Error("door must be 1..3");
  if (c.type === "show" && !(GC_COMPONENTS as readonly string[]).includes(c.payload.component)) throw new Error("unknown component");
}

/** Keeps seq strictly increasing for the lifetime of the adapter (survives iframe reloads, which is allowed). */
export class GameCenterSequencer {
  private seq = 0;
  private n = 0;
  build(c: GcCommand): GcOutgoing {
    validateCommand(c);
    const id = `gc-${++this.n}`;
    const msg: GcOutgoing = { channel: "joygather", type: c.type, id };
    if (c.type !== "hello") msg.seq = ++this.seq;
    if ("payload" in c) msg.payload = c.payload;
    return msg;
  }
}

export type GcIncoming =
  | { event: "ready"; version: string | null; components: string[]; types: string[] }
  | { event: "animationDone"; id: string | null; seq: number | null; type: string | null }
  | { event: "rejected"; id: string | null; seq: number | null; reason: string };

const str = (v: unknown) => (typeof v === "string" ? v : null);
const num = (v: unknown) => (typeof v === "number" ? v : null);
const strs = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);

/** Accepts only exact Spline origin + our iframe + channel 'joygather'. */
export function parseGameCenterMessage(e: { origin: string; source: unknown; data: unknown }, frameWindow: unknown, allowedOrigin: string = selfOrigin()): GcIncoming | null {
  if (e.origin !== allowedOrigin || !isFromSceneFrame(e.source, frameWindow)) return null;
  const d = e.data;
  if (typeof d !== "object" || d === null) return null;
  const r = d as Record<string, unknown>;
  if (r["channel"] !== "joygather") return null;
  if (r["event"] === "ready") return { event: "ready", version: str(r["version"]), components: strs(r["components"]), types: strs(r["types"]) };
  if (r["event"] === "animationDone") return { event: "animationDone", id: str(r["id"]), seq: num(r["seq"]), type: str(r["type"]) };
  if (r["event"] === "rejected") return { event: "rejected", id: str(r["id"]), seq: num(r["seq"]), reason: str(r["reason"]) ?? "rejected" };
  return null;
}
