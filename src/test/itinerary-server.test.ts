import { afterEach, describe, expect, it, vi } from "vitest";
import { generatePlan, setItineraryProvider, type ItineraryProvider } from "@/features/itinerary/generate.server";

const plan = { summary: "Family celebration", activities: [
  { title: "Welcome", minutes: 10, instructions: "Meet in pairs", materials: "" },
  { title: "Bingo", minutes: 20, instructions: "Play seated", materials: "Cards" },
] };
afterEach(() => setItineraryProvider(null));
describe("itinerary generation", () => {
  it("is switched off (unavailable, so the credit is refunded) until a provider is configured", async () => {
    expect(await generatePlan("Family dinner", 30, "en", { type: "family_dinner", guests: 12, location: "physical" })).toEqual({ ok: false, error: "unavailable" });
  });
  it("sends only event facts to the provider and returns the personalized plan", async () => {
    const provider = vi.fn<ItineraryProvider>().mockResolvedValue({ text: JSON.stringify(plan) });
    setItineraryProvider(provider);
    expect(await generatePlan("Family dinner with seated games", 30, "en", { type: "family_dinner", guests: 12, location: "physical" })).toEqual({ ok: true, plan });
    const request = provider.mock.calls[0]?.[0];
    expect(JSON.parse(request?.input ?? "{}")).toEqual({ description: "Family dinner with seated games", durationMinutes: 30, type: "family_dinner", guests: 12, location: "physical" });
    expect(request?.instructions).toContain("English");
    expect(provider).toHaveBeenCalledTimes(1);
  });
  it("does not accept output that breaks the plan rules", async () => {
    setItineraryProvider(async () => ({ text: "{" }));
    expect(await generatePlan("Family celebration", 30, "es", { type: "other", guests: null, location: "virtual" })).toEqual({ ok: false, error: "unavailable" });
  });
  it("preserves a refusal without retrying", async () => {
    const provider = vi.fn<ItineraryProvider>().mockResolvedValue({ error: "refused" });
    setItineraryProvider(provider);
    expect(await generatePlan("Unsafe celebration", 30, "es", { type: "other", guests: null, location: "physical" })).toEqual({ ok: false, error: "refused" });
    expect(provider).toHaveBeenCalledTimes(1);
  });
  it("does not retry a failed provider automatically", async () => {
    const provider = vi.fn<ItineraryProvider>().mockRejectedValue(new Error("failed"));
    setItineraryProvider(provider);
    expect(await generatePlan("Family celebration", 30, "es", { type: "other", guests: null, location: "physical" })).toEqual({ ok: false, error: "unavailable" });
    expect(provider).toHaveBeenCalledTimes(1);
  });
});
