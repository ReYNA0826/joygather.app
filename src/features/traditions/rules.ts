import { z } from "zod";

/** Client mirrors of server limits; the database re-checks every rule. */
export const wishInput = z.object({ kind: z.enum(["wish", "thanks"]), message: z.string().trim().min(1).max(500) });
export const capsuleInput = z.object({ title: z.string().trim().min(1).max(120), opensAt: z.date() })
  .refine((v) => v.opensAt.getTime() > Date.now(), { path: ["opensAt"], message: "future" });
export const capsuleEntryInput = z.string().trim().min(1).max(2000);
export const adventDoorInput = z.object({ day: z.number().int().min(1).max(24), title: z.string().trim().min(1).max(120), message: z.string().trim().min(1).max(2000) });
export const ADVENT_DAYS = 24;

/** Ornament slots on the drawn tree (percent coordinates); extra wishes still show in the list. */
export const ORNAMENT_SLOTS: ReadonlyArray<readonly [number, number]> = [
  [50, 25], [42, 32], [58, 31], [36, 41], [50, 40], [64, 42], [31, 52], [44, 51], [57, 52], [69, 53],
  [27, 63], [39, 62], [51, 63], [63, 62], [74, 64], [23, 74], [35, 74], [47, 75], [59, 74], [71, 75], [80, 76],
];
