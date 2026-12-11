import { z } from "zod";
export const CHALLENGE_POINTS = 100;
export const wheelConfig = z.array(z.string().trim().min(1).max(200)).length(8);
export const pollConfig = z.array(z.object({ prompt: z.string().trim().min(1).max(200), options: z.array(z.string().trim().min(1).max(80)).min(2).max(8) })).min(1).max(20);
export type PartyMode = "wheel" | "voting";
export function winningChoices(counts: readonly number[]): number[] {
  const max = Math.max(0, ...counts);
  return max === 0 ? [] : counts.flatMap((count, i) => count === max ? [i] : []);
}
