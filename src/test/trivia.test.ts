import { describe, expect, it } from "vitest";
import { christmasPack, isValidQuestion } from "@/features/trivia/questions";

describe("trivia questions", () => {
  it("ships the same 12 Christmas questions in Spanish and English, all valid", () => {
    const es = christmasPack("es"), en = christmasPack("en");
    expect(es).toHaveLength(12); expect(en).toHaveLength(12);
    es.forEach((q, i) => { expect(isValidQuestion(q)).toBe(true); expect(q.correct).toBe(en[i]!.correct); });
  });
  it("rejects a question whose correct answer points outside its options", () => {
    expect(isValidQuestion({ prompt: "x", options: ["a", "b"], correct: 2 })).toBe(false);
    expect(isValidQuestion({ prompt: "x", options: ["a"], correct: 0 })).toBe(false);
  });
});
