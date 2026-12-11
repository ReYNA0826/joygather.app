import { describe, expect, it } from "vitest";
import { agendaRows, itineraryInput, parseItinerary } from "@/features/itinerary/schema";

const plan = { summary: "Cena familiar con juegos tranquilos", activities: [
  { title: "Bienvenida", minutes: 15, instructions: "Conversar en parejas", materials: "" },
  { title: "Bingo", minutes: 45, instructions: "Jugar sentados", materials: "Cartones" },
] };

describe("host itinerary", () => {
  it("accepts a personalized Spanish celebration brief", () => {
    expect(itineraryInput.parse({ celebrationId: "00000000-0000-4000-8000-000000000001", description: "  Cena familiar con juegos tranquilos  ", minutes: 60, language: "es" }).description).toBe("Cena familiar con juegos tranquilos");
  });
  it("requires the activities to fill the selected duration", () => {
    expect(parseItinerary(JSON.stringify(plan), 60).activities).toHaveLength(2);
    expect(() => parseItinerary(JSON.stringify(plan), 120)).toThrow("invalid_duration");
  });
  it("rejects invalid activity durations rather than saving them", () => {
    expect(() => parseItinerary(JSON.stringify({ ...plan, activities: [{ ...plan.activities[0], minutes: -5 }] }), 60)).toThrow();
  });
  it("appends timed activities without changing existing sort positions", () => {
    const rows = agendaRows(plan, "celebration-1", "2026-12-25T23:50:00.000Z", 8);
    expect(rows.map((r) => r.sort)).toEqual([8, 9]);
    expect(rows.map((r) => r.starts_at)).toEqual(["2026-12-25T23:50:00.000Z", "2026-12-26T00:05:00.000Z"]);
    expect(rows[1]?.description).toBe("Jugar sentados\nCartones");
  });
});