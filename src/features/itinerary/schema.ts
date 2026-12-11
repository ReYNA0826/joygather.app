import { z } from "zod";

export const itineraryInput = z.object({
  celebrationId: z.string().uuid(),
  description: z.string().trim().min(15).max(2000),
  minutes: z.number().int().min(30).max(480),
  language: z.enum(["es", "en"]),
});

export const itinerarySchema = z.object({
  summary: z.string().trim().min(1).max(600),
  activities: z.array(z.object({
    title: z.string().trim().min(1).max(120),
    minutes: z.number().int().min(1).max(480),
    instructions: z.string().trim().min(1).max(350),
    materials: z.string().trim().max(100),
  })).min(2).max(16),
});
export type Itinerary = z.infer<typeof itinerarySchema>;

export function parseItinerary(text: string, minutes: number): Itinerary {
  const plan = itinerarySchema.parse(JSON.parse(text));
  if (plan.activities.reduce((sum, a) => sum + a.minutes, 0) !== minutes) throw new Error("invalid_duration");
  return plan;
}

export function agendaRows(plan: Itinerary, celebrationId: string, startsAt: string, firstSort: number) {
  let elapsed = 0;
  return plan.activities.map((a, index) => {
    const starts_at = new Date(Date.parse(startsAt) + elapsed * 60_000).toISOString();
    elapsed += a.minutes;
    return { celebration_id: celebrationId, title: a.title, description: [a.instructions, a.materials].filter(Boolean).join("\n"), starts_at, sort: firstSort + index };
  });
}