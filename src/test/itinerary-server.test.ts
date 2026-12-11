import { beforeEach, describe, expect, it, vi } from "vitest";
import { generatePlan } from "@/features/itinerary/generate.server";

const { stream } = vi.hoisted(() => ({ stream: vi.fn() }));
vi.mock("@lovable.dev/ai-gateway", () => ({ streamResponse: stream, GatewayError: class extends Error {} }));
const plan = { summary: "Family celebration", activities: [
  { title: "Welcome", minutes: 10, instructions: "Meet in pairs", materials: "" },
  { title: "Bingo", minutes: 20, instructions: "Play seated", materials: "Cards" },
] };
async function* events(values: unknown[]) { for (const value of values) yield value; }
beforeEach(() => stream.mockReset());
describe("itinerary generation", () => {
  it("consumes the complete response stream and returns the personalized plan", async () => {
    const text = JSON.stringify(plan);
    stream.mockResolvedValue(events([{ type: "response.output_text.delta", delta: text.slice(0, 20) }, { type: "response.output_text.delta", delta: text.slice(20) }, { type: "response.completed" }]));
    expect(await generatePlan("Family dinner with seated games", 30, "en", { type: "family_dinner", guests: 12, location: "physical" })).toEqual({ ok: true, plan });
    const payload = stream.mock.calls[0]?.[0];
    expect(payload?.model).toBe("openai/gpt-6-astra");
    expect(JSON.parse(payload?.input).guests).toBe(12);
    expect(payload?.instructions).toContain("English");
    expect(stream).toHaveBeenCalledTimes(1);
  });
  it("does not accept incomplete output", async () => {
    stream.mockResolvedValue(events([{ type: "response.output_text.delta", delta: JSON.stringify(plan) }, { type: "response.incomplete" }]));
    expect(await generatePlan("Family celebration", 30, "es", { type: "other", guests: null, location: "virtual" })).toEqual({ ok: false, error: "unavailable" });
  });
  it("preserves a refusal without retrying", async () => {
    stream.mockResolvedValue(events([{ type: "response.refusal.delta", delta: "No" }, { type: "response.completed" }]));
    expect(await generatePlan("Unsafe celebration", 30, "es", { type: "other", guests: null, location: "physical" })).toEqual({ ok: false, error: "refused" });
    expect(stream).toHaveBeenCalledTimes(1);
  });
  it("does not retry a failed stream automatically", async () => {
    async function* interrupted() { yield { type: "response.output_text.delta", delta: "{" }; throw new Error("failed"); }
    stream.mockResolvedValue(interrupted());
    expect(await generatePlan("Family celebration", 30, "es", { type: "other", guests: null, location: "physical" })).toEqual({ ok: false, error: "unavailable" });
    expect(stream).toHaveBeenCalledTimes(1);
  });
});