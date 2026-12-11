import { describe, expect, it } from "vitest";
import { openBlock, remainingMs, stealBlock, type WeGift, type WeSnapshot } from "@/features/elephant/rules";
import { parseCreate } from "@/features/elephant/schema";

const gift = (o: Partial<WeGift>): WeGift => ({ id: "g", number: 1, status: "open", owner_id: "b", opened_by: "b", steal_count: 0, description: null, has_photo: false, ...o });
const snap = (o: Partial<WeSnapshot["game"]> = {}, me = "a"): Pick<WeSnapshot, "game" | "me"> => ({
  me,
  game: { id: "x", name: "n", status: "playing", version: 1, join_code: null, budget_min: null, budget_max: null, currency: "USD", max_players: 4, gift_count: 4,
    max_steals: 2, turn_seconds: 60, final_swap: true, order_mode: "random", current_player_id: "a", turn_deadline: null, paused_from: null, paused_remaining_ms: null,
    last_steal_gift: null, last_steal_from: null, last_steal_by: null, screen_code: null, mode: "classic", last_twist: null, ...o },
});

describe("white elephant rules (UI mirror of server)", () => {
  it("only the current player may act", () => {
    expect(stealBlock(snap({ current_player_id: "b" }), gift({}))).toBe("not_your_turn");
    expect(openBlock(snap(), gift({ status: "closed", owner_id: null }))).toBeNull();
  });
  it("locked gifts cannot be stolen", () => expect(stealBlock(snap(), gift({ status: "locked" }))).toBe("locked"));
  it("no immediate steal-back of the same gift", () => {
    expect(stealBlock(snap({ last_steal_gift: "g", last_steal_from: "a", last_steal_by: "b" }), gift({}))).toBe("no_steal_back");
    expect(stealBlock(snap({ last_steal_gift: "other", last_steal_from: "a" }), gift({}))).toBeNull();
  });
  it("cannot steal your own gift or a wrapped one", () => {
    expect(stealBlock(snap(), gift({ owner_id: "a" }))).toBe("own_gift");
    expect(stealBlock(snap(), gift({ status: "closed" }))).toBe("closed");
  });
  it("paused games block every move", () => expect(stealBlock(snap({ status: "paused" }), gift({}))).toBe("paused"));
  it("final swap allows unlocked gifts only and no opening", () => {
    expect(stealBlock(snap({ status: "final_swap" }), gift({}))).toBeNull();
    expect(stealBlock(snap({ status: "final_swap" }), gift({ status: "locked" }))).toBe("locked");
    expect(openBlock(snap({ status: "final_swap" }), gift({ status: "closed" }))).toBe("not_running");
  });
  it("timer uses server clock offset and freezes while paused", () => {
    const now = 1_000_000;
    expect(remainingMs({ status: "playing", turn_deadline: new Date(now + 60_000).toISOString(), paused_remaining_ms: null }, 5_000, now)).toBe(55_000);
    expect(remainingMs({ status: "paused", turn_deadline: null, paused_remaining_ms: 12_000 }, 0, now)).toBe(12_000);
  });
});

describe("create game defaults and limits", () => {
  const base = { name: "Familia", bmin: "", bmax: "", currency: "USD", players: "4", gifts: "4", steals: "2", seconds: "60", final: true, order: "random" };
  it("accepts the owner's defaults", () => {
    const r = parseCreate(base);
    expect("value" in r && r.value).toMatchObject({ max_steals: 2, turn_seconds: 60, final_swap: true, order_mode: "random" });
  });
  it("requires at least as many gifts as players", () => expect(parseCreate({ ...base, gifts: "3" })).toEqual({ error: "gifts" }));
  it("rejects out-of-range numbers", () => expect(parseCreate({ ...base, seconds: "5" })).toEqual({ error: "range" }));
});
