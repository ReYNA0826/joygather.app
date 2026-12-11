import { describe, expect, it } from "vitest";
import { GAME_MODES, actionableModes, soonModes } from "@/features/games/modes";

describe("game modes shown in the games hub", () => {
  it("lists only the games that are really built as available", () => {
    expect(actionableModes().map((m) => m.key)).toEqual(["white-elephant", "secret-santa", "trivia", "bingo", "challenge-wheel", "voting", "leaderboards", "party-tv"]);
    expect(actionableModes().map((m) => m.to)).toEqual(["/app/white-elephant", "/app/secret-santa", "/app/trivia", "/app/bingo", "/app/challenge-wheel", "/app/voting", "/app/leaderboards", "/app/party-tv"]);
  });

  it("gives every coming-soon mode no link, so it can never render a button that pretends to work", () => {
    const soon = soonModes();
    expect(soon).toEqual([]);
    for (const m of soon) {
      expect(m.to).toBeUndefined();
      expect(m.available).toBe(false);
    }
  });

  it("splits the catalogue with no mode lost or duplicated", () => {
    const keys = [...actionableModes(), ...soonModes()].map((m) => m.key).sort();
    expect(keys).toEqual([...GAME_MODES].map((m) => m.key).sort());
    expect(new Set(keys).size).toBe(GAME_MODES.length);
  });
});
