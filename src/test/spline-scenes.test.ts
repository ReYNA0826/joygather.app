import { describe, expect, it } from "vitest";
import { GameCenterSequencer, parseGameCenterMessage } from "@/design-system/3d/game-center-protocol";
import { jollyPlay, jollyReaction, parseJollyMessage } from "@/design-system/3d/jolly-protocol";
import { flags } from "@/lib/flags";
import type { WeSnapshot, WeGift } from "@/features/elephant/rules";

const frame = {};
const O = "https://my.spline.design";

describe("Game Center adapter", () => {
  it("gift box and Jolly remain on; Game Center is available for Party TV", () => {
    expect(flags.spline_gift_box).toBe(true);
    expect(flags.spline_jolly).toBe(true);
    expect(flags.spline_game_center).toBe(true);
  });
  it("seq strictly increases, hello has none, channel is joygather", () => {
    const s = new GameCenterSequencer();
    const a = s.build({ type: "dice", payload: { value: 3 } });
    const h = s.build({ type: "hello" });
    const b = s.build({ type: "overview" });
    expect(a).toMatchObject({ channel: "joygather", type: "dice", seq: 1, payload: { value: 3 } });
    expect(h.seq).toBeUndefined();
    expect(b.seq).toBe(2);
    expect("payload" in b).toBe(false);
  });
  it("rejects out-of-range payloads", () => {
    const s = new GameCenterSequencer();
    expect(() => s.build({ type: "dice", payload: { value: 7 } })).toThrow();
    expect(() => s.build({ type: "wheel", payload: { segment: 8 } })).toThrow();
    expect(() => s.build({ type: "doors", payload: { door: 0 } })).toThrow();
    expect(() => s.build({ type: "dice", payload: { value: 2.5 } })).toThrow();
  });
  it("accepts only exact origin + our frame + channel", () => {
    const ok = { origin: O, source: frame, data: { channel: "joygather", event: "ready", version: "1.1", components: ["MagicDice"], types: ["dice"] } };
    expect(parseGameCenterMessage(ok, frame, "https://my.spline.design")?.event).toBe("ready");
    expect(parseGameCenterMessage({ ...ok, origin: "https://my.spline.design.evil.com" }, frame, "https://my.spline.design")).toBeNull();
    expect(parseGameCenterMessage({ ...ok, source: {} }, frame, "https://my.spline.design")).toBeNull();
    expect(parseGameCenterMessage({ ...ok, data: { event: "ready" } }, frame, "https://my.spline.design")).toBeNull();
  });
});

describe("Jolly", () => {
  it("builds messages and accepts only our own origin, our iframe and channel joygather", () => {
    const S = window.location.origin;
    expect(jollyPlay("wave", "x")).toEqual({ channel: "joygather", type: "play", name: "wave", id: "x" });
    expect(parseJollyMessage({ origin: S, source: frame, data: { channel: "joygather", event: "ready", animations: ["wave"], missing: [] } }, frame)).toEqual({ kind: "ready", animations: ["wave"], missing: [] });
    expect(parseJollyMessage({ origin: S, source: frame, data: { channel: "joygather", event: "animationEnd", name: "wave", id: "x" } }, frame)).toEqual({ kind: "animationEnd", animation: "wave", id: "x" });
    expect(parseJollyMessage({ origin: S, source: frame, data: { channel: "joygather", event: "animationEnd", name: "fly" } }, frame)).toBeNull();
    expect(parseJollyMessage({ origin: O, source: frame, data: { channel: "joygather", event: "ready" } }, frame)).toBeNull();
    expect(parseJollyMessage({ origin: S, source: {}, data: { channel: "joygather", event: "ready" } }, frame)).toBeNull();
    expect(parseJollyMessage({ origin: S, source: frame, data: { event: "ready" } }, frame)).toBeNull();
  });
  const gift = (status: WeGift["status"], steal_count = 0): WeGift => ({ id: Math.random().toString(), number: 1, status, owner_id: null, opened_by: null, steal_count, description: null, has_photo: false });
  const snap = (over: Partial<WeSnapshot["game"]>, gifts: WeGift[], players = 2): WeSnapshot => ({
    server_now: "", me: null, events: [], gifts,
    players: Array.from({ length: players }, (_, i) => ({ id: `p${i}`, name: "x", seat: i, connected: true })),
    game: { id: "g", status: "playing", ...over } as WeSnapshot["game"],
  });
  it("maps server state changes to reactions", () => {
    expect(jollyReaction(null, snap({}, []))).toBeNull();
    expect(jollyReaction(snap({ status: "lobby" }, [], 2), snap({ status: "lobby" }, [], 3))).toBe("wave");
    expect(jollyReaction(snap({}, [gift("closed")]), snap({}, [gift("open")]))).toBe("giftOpen");
    expect(jollyReaction(snap({}, [gift("open", 0)]), snap({}, [gift("open", 1)]))).toBe("steal");
    expect(jollyReaction(snap({}, [gift("open", 1)]), snap({}, [gift("locked", 2)]))).toBe("dance");
    expect(jollyReaction(snap({}, []), snap({ status: "finished" }, []))).toBe("victory");
    expect(jollyReaction(snap({}, [gift("open")]), snap({}, [gift("open")]))).toBeNull();
  });
});

import { isFromSceneFrame } from "@/design-system/3d/spline-protocol";
describe("nested scene frames", () => {
  it("accepts our iframe or a frame inside it, rejects others", () => {
    const frame: { parent: unknown } = { parent: null };
    frame.parent = frame;
    const inner = { parent: frame };
    const stranger: { parent: unknown } = { parent: null };
    stranger.parent = stranger;
    expect(isFromSceneFrame(frame, frame)).toBe(true);
    expect(isFromSceneFrame(inner, frame)).toBe(true);
    expect(isFromSceneFrame(stranger, frame)).toBe(false);
  });
});
