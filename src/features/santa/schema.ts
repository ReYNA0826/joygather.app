import { z } from "zod";
import { isValidTimeZone, zonedToUtc } from "@/lib/datetime";

const money = z.string().trim().refine((v) => v === "" || (/^\d+(\.\d{1,2})?$/.test(v) && Number(v) <= 1_000_000), "number");
const optDate = z.string().refine((v) => v === "" || /^\d{4}-\d{2}-\d{2}$/.test(v), "date");
const optTime = z.string().refine((v) => v === "" || /^\d{2}:\d{2}$/.test(v), "time");

export const groupSchema = z
  .object({
    name: z.string().trim().min(1, "required").max(100, "tooLong"),
    celebration_id: z.string(),
    budget_min: money,
    // A number, or free text such as "Sin límite".
    budget_max: z.string().trim().max(60, "tooLong").refine((v) => !/[\u0000-\u001f\u007f]/.test(v), "tooLong"),
    currency: z.string().regex(/^[A-Z]{3}$/),
    exchange_date: optDate,
    exchange_time: optTime,
    deadline_date: optDate,
    deadline_time: optTime,
    timezone: z.string().refine(isValidTimeZone, "timezone"),
  })
  .superRefine((v, ctx) => {
    const problem = groupRuleProblem(v);
    if (problem) ctx.addIssue({ code: "custom", path: [problem.field], message: problem.message });
  });
export type GroupForm = z.infer<typeof groupSchema>;

/** Budget min ≤ max, and the sign-up deadline must come before the exchange. */
export function groupRuleProblem(v: Pick<GroupForm, "budget_min" | "budget_max" | "exchange_date" | "exchange_time" | "deadline_date" | "deadline_time" | "timezone">):
  { field: keyof GroupForm; message: string } | null {
  if (v.budget_min && isAmount(v.budget_max) && Number(v.budget_min) > Number(v.budget_max)) return { field: "budget_max", message: "budgetOrder" };
  const ex = toUtc(v.exchange_date, v.exchange_time, v.timezone, "12:00");
  const dl = toUtc(v.deadline_date, v.deadline_time, v.timezone, "23:59");
  if (ex && dl && dl.getTime() >= ex.getTime()) return { field: "deadline_date", message: "deadlineOrder" };
  return null;
}

/** True when the max budget field holds a plain amount rather than free text. */
export function isAmount(v: string): boolean {
  return /^\d+(\.\d{1,2})?$/.test(v.trim()) && Number(v) <= 1_000_000;
}

export function toUtc(date: string, time: string, tz: string, fallbackTime: string): Date | null {
  if (!date) return null;
  return zonedToUtc(date, time || fallbackTime, tz);
}

export const wishSchema = z.object({
  title: z.string().trim().min(1, "required").max(120, "tooLong"),
  url: z.string().trim().max(500, "tooLong").refine((v) => v === "" || /^https:\/\/\S+$/.test(v), "url"),
  note: z.string().trim().max(300, "tooLong"),
});
export type WishForm = z.infer<typeof wishSchema>;

export const DRAW_RESULTS = ["ok", "too_few", "impossible", "drawn"] as const;
export type DrawResult = (typeof DRAW_RESULTS)[number];
export const JOIN_ERRORS = ["auth", "name", "invalid", "drawn", "closed", "full"] as const;
