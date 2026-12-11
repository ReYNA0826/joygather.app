import { describe, expect, it } from "vitest";
import { hasLine, FREE_CELL, DECK_SIZE } from "@/features/bingo/rules";
import { SYMBOLS } from "@/features/bingo/symbols";
import { snapshotSchema } from "@/features/bingo/api";
describe("Bingo rule mirror", () => {
  it("completes each of the five rows", () => {
    for (let row = 0; row < 5; row++) expect(hasLine(Array.from({ length: 5 }, (_, col) => row * 5 + col).filter((c) => c !== FREE_CELL))).toBe(true);
  });
  it("completes each of the five columns", () => {
    for (let col = 0; col < 5; col++) expect(hasLine(Array.from({ length: 5 }, (_, row) => row * 5 + col).filter((c) => c !== FREE_CELL))).toBe(true);
  });
  it("counts the free centre in either diagonal", () => {
    expect(FREE_CELL).toBe(12); expect(hasLine([0, 6, 18, 24])).toBe(true); expect(hasLine([4, 8, 16, 20])).toBe(true);
  });
  it("rejects incomplete lines and repeated marks", () => {
    expect(hasLine([])).toBe(false); expect(hasLine([0, 1, 2, 3])).toBe(false); expect(hasLine([0, 0, 0, 0, 0])).toBe(false); expect(hasLine([0, 6, 18])).toBe(false);
  });
  it("has one real picture for each of the 40 server identifiers", () => {
    expect(DECK_SIZE).toBe(40); expect(SYMBOLS).toHaveLength(DECK_SIZE); expect(new Set(SYMBOLS).size).toBe(DECK_SIZE);
  });
  it("rejects invalid snapshot card size or picture IDs", () => {
    const base = { id: "game", name: "Bingo", status: "playing", version: 1, deck_size: 40, drawn: [4], join_code: null, screen_code: null, players: [], me: { id: "player", name: "Ana", rank: null, card: [...Array.from({length:24}, (_,i)=>i).slice(0,12),-1,...Array.from({length:24}, (_,i)=>i).slice(12)], marks: [] } };
    expect(snapshotSchema.safeParse(base).success).toBe(true);
    expect(snapshotSchema.safeParse({ ...base, drawn: [40] }).success).toBe(false);
    expect(snapshotSchema.safeParse({ ...base, me: { ...base.me, card: [0,1] } }).success).toBe(false);
  });
});
