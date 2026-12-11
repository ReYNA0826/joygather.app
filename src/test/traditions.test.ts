import { describe, it, expect } from "vitest";
import { wishInput, capsuleInput, capsuleEntryInput, adventDoorInput, ADVENT_DAYS } from "@/features/traditions/rules";

describe("Phase 3 traditions rules", () => {
  it("accepts only wishes or thanks of 1-500 characters", () => {
    expect(wishInput.safeParse({ kind: "wish", message: "Paz" }).success).toBe(true);
    expect(wishInput.safeParse({ kind: "thanks", message: "a".repeat(500) }).success).toBe(true);
    expect(wishInput.safeParse({ kind: "wish", message: "   " }).success).toBe(false);
    expect(wishInput.safeParse({ kind: "wish", message: "a".repeat(501) }).success).toBe(false);
    expect(wishInput.safeParse({ kind: "secret", message: "x" }).success).toBe(false);
  });
  it("requires a time capsule to open in the future", () => {
    expect(capsuleInput.safeParse({ title: "2030", opensAt: new Date(Date.now() + 60_000) }).success).toBe(true);
    expect(capsuleInput.safeParse({ title: "Pasado", opensAt: new Date(Date.now() - 60_000) }).success).toBe(false);
    expect(capsuleEntryInput.safeParse("a".repeat(2001)).success).toBe(false);
  });
  it("has exactly 24 advent days", () => {
    expect(ADVENT_DAYS).toBe(24);
    expect(adventDoorInput.safeParse({ day: 24, title: "t", message: "m" }).success).toBe(true);
    expect(adventDoorInput.safeParse({ day: 0, title: "t", message: "m" }).success).toBe(false);
    expect(adventDoorInput.safeParse({ day: 25, title: "t", message: "m" }).success).toBe(false);
  });
});
