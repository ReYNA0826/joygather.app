import { describe, expect, it } from "vitest";
import { zonedToUtc, utcToZoned } from "@/lib/datetime";
import { buildIcs } from "@/lib/ics";
import { rsvpStats, celebrationSchema, celebrationTypeLabel } from "@/features/celebrations/schema";

describe("time zones", () => {
  it("converts New York winter wall time to UTC", () => {
    expect(zonedToUtc("2026-12-24", "19:00", "America/New_York").toISOString()).toBe("2026-12-25T00:00:00.000Z");
  });
  it("converts Madrid wall time to UTC", () => {
    expect(zonedToUtc("2026-12-24", "21:30", "Europe/Madrid").toISOString()).toBe("2026-12-24T20:30:00.000Z");
  });
  it("round-trips through utcToZoned", () => {
    expect(utcToZoned("2026-07-04T23:00:00.000Z", "America/Los_Angeles")).toEqual({ date: "2026-07-04", time: "16:00" });
  });
});

describe("ics", () => {
  it("writes UTC start and 3h default end", () => {
    const ics = buildIcs({ uid: "x", title: "Cena, familia", start: new Date("2026-12-25T00:00:00Z") }, new Date("2026-12-01T00:00:00Z"));
    expect(ics).toContain("DTSTART:20261225T000000Z");
    expect(ics).toContain("DTEND:20261225T030000Z");
    expect(ics).toContain("SUMMARY:Cena\\, familia");
  });
});

describe("rsvp stats", () => {
  it("counts attendees as yes plus their plus-ones, and unanswered as pending", () => {
    const s = rsvpStats(5, [{ status: "yes", plus_ones: 2 }, { status: "yes", plus_ones: 0 }, { status: "no", plus_ones: 0 }, { status: "maybe", plus_ones: 1 }]);
    expect(s).toEqual({ yes: 2, no: 1, maybe: 1, pending: 1, attendees: 4 });
  });
});

describe("celebration form", () => {
  const base = {
    title: "Fiesta", celebration_type: "christmas_party", celebration_type_label: "", date: "2026-12-24", time: "19:00", timezone: "America/New_York",
    location_kind: "physical", location_text: "", location_url: "", description: "", dress_code: "",
    budget_amount: "", budget_currency: "USD", expected_guests: "", privacy: "private",
  };
  it("requires a join link for virtual celebrations", () => {
    expect(celebrationSchema.safeParse({ ...base, location_kind: "virtual" }).success).toBe(false);
  });
  it("rejects non-https links", () => {
    expect(celebrationSchema.safeParse({ ...base, location_url: "javascript:alert(1)" }).success).toBe(false);
  });
  it("asks for the host's own type when they pick other", () => {
    expect(celebrationSchema.safeParse({ ...base, celebration_type: "other" }).success).toBe(false);
    expect(celebrationSchema.safeParse({ ...base, celebration_type: "other", celebration_type_label: "Fiesta de Navidad de la firma" }).success).toBe(true);
    expect(celebrationSchema.safeParse({ ...base, celebration_type: "other", celebration_type_label: "x".repeat(61) }).success).toBe(false);
  });
  it("shows the host's own words for other", () => {
    const t = (k: string) => `T:${k}`;
    expect(celebrationTypeLabel({ celebration_type: "other", celebration_type_label: "Posada" }, t)).toBe("Posada");
    expect(celebrationTypeLabel({ celebration_type: "corporate", celebration_type_label: "Posada" }, t)).toBe("T:types.corporate");
    expect(celebrationTypeLabel({ celebration_type: "other", celebration_type_label: null }, t)).toBe("T:types.other");
  });
});
