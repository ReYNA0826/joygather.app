import { z } from "zod";
import { isValidTimeZone } from "@/lib/datetime";

export const CELEBRATION_TYPES = ["christmas_party", "family_dinner", "corporate", "other"] as const;
export const PRIVACY = ["private", "link", "public"] as const;
export const RSVP_STATUSES = ["yes", "no", "maybe"] as const;

const optionalText = (max: number) => z.string().trim().max(max, "tooLong");

export const celebrationSchema = z
  .object({
    title: z.string().trim().min(1, "required").max(120, "tooLong"),
    celebration_type: z.enum(CELEBRATION_TYPES),
    celebration_type_label: optionalText(60),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "required"),
    time: z.string().regex(/^\d{2}:\d{2}$/, "required"),
    timezone: z.string().refine(isValidTimeZone, "timezone"),
    location_kind: z.enum(["physical", "virtual"]),
    location_text: optionalText(300),
    location_url: z.string().trim().max(500, "tooLong").refine((v) => v === "" || /^https:\/\/\S+$/.test(v), "url"),
    description: optionalText(2000),
    dress_code: optionalText(120),
    budget_amount: z.string().trim().refine((v) => v === "" || (/^\d+(\.\d{1,2})?$/.test(v) && Number(v) <= 9_999_999_999), "number"),
    budget_currency: z.string().regex(/^[A-Z]{3}$/),
    expected_guests: z.string().trim().refine((v) => v === "" || (/^\d+$/.test(v) && Number(v) <= 10000), "number"),
    privacy: z.enum(PRIVACY),
  })
  .superRefine((v, ctx) => {
    if (v.celebration_type === "other" && !v.celebration_type_label) ctx.addIssue({ code: "custom", path: ["celebration_type_label"], message: "required" });
    if (v.location_kind === "virtual" && !v.location_url) ctx.addIssue({ code: "custom", path: ["location_url"], message: "required" });
  });
export type CelebrationForm = z.infer<typeof celebrationSchema>;

/** The type shown to people: the host's own words for "other", otherwise the translated name. */
export function celebrationTypeLabel(c: { celebration_type: string; celebration_type_label?: string | null }, t: (key: string) => string) {
  return c.celebration_type === "other" && c.celebration_type_label ? c.celebration_type_label : t(`types.${c.celebration_type}`);
}

/** Fields shown on each step of the creation wizard. */
export const STEP_FIELDS: (keyof CelebrationForm)[][] = [
  ["title", "celebration_type", "celebration_type_label", "description"],
  ["date", "time", "timezone"],
  ["location_kind", "location_text", "location_url"],
  ["dress_code", "budget_amount", "budget_currency", "expected_guests"],
  ["privacy"],
];

export const guestSchema = z.object({
  name: z.string().trim().min(1, "required").max(100, "tooLong"),
  email: z.string().trim().max(255, "tooLong").refine((v) => v === "" || z.string().email().safeParse(v).success, "email"),
  phone: z.string().trim().max(40, "tooLong"),
  plus_ones_allowed: z.string().trim().refine((v) => /^\d{1,2}$/.test(v) && Number(v) <= 20, "number"),
});
export type GuestForm = z.infer<typeof guestSchema>;

export const rsvpSchema = z.object({
  status: z.enum(RSVP_STATUSES),
  plus_ones: z.string().refine((v) => /^\d{1,2}$/.test(v) && Number(v) <= 20, "number"),
  dietary_notes: optionalText(300),
  bringing: optionalText(200),
  message: optionalText(500),
});
export type RsvpForm = z.infer<typeof rsvpSchema>;

/** Reply through the group link: the guest also says who they are. */
export const groupRsvpSchema = rsvpSchema.extend({
  name: guestSchema.shape.name,
  email: guestSchema.shape.email,
  phone: guestSchema.shape.phone,
});
export type GroupRsvpForm = z.infer<typeof groupRsvpSchema>;

export interface ResponseLike { status: string; plus_ones: number }

/** RSVP totals: attendees = yes answers plus their plus-ones. Guests without an answer count as pending. */
export function rsvpStats(guestCount: number, responses: ResponseLike[]) {
  const s = { yes: 0, no: 0, maybe: 0, pending: 0, attendees: 0 };
  for (const r of responses) {
    if (r.status === "yes") { s.yes++; s.attendees += 1 + r.plus_ones; }
    else if (r.status === "no") s.no++;
    else if (r.status === "maybe") s.maybe++;
  }
  s.pending = Math.max(0, guestCount - s.yes - s.no - s.maybe);
  return s;
}
