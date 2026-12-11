import { describe, expect, it } from "vitest";
import { normalizeDesign, TEMPLATES, templateNeedsOpening, withTemplate } from "@/features/invitations/design";

describe("invitation design rules", () => {
  it("never allows champagne accent on an ivory background", () => {
    expect(normalizeDesign({ template: "luxury", scheme: "ivory", accent: "champagne" }).accent).toBe("burgundy");
  });
  it("unknown values fall back to a valid design", () => {
    const d = normalizeDesign({ template: "x", scheme: "neon", headline: 3 });
    expect(d.template).toBe("magic_envelope");
    expect(d.scheme).toBe("emerald");
    expect(d.headline).toBe("");
  });
  it("cuts texts to their limits", () => {
    expect(normalizeDesign({ message: "a".repeat(999) }).message).toHaveLength(400);
  });
  it("switching template keeps texts but resets colours", () => {
    const d = withTemplate(normalizeDesign({ headline: "Hola", scheme: "burgundy" }), "golden_ticket");
    expect(d).toMatchObject({ template: "golden_ticket", scheme: "midnight", headline: "Hola" });
  });
  it("offers all nine designs and normalizes each one", () => {
    expect(TEMPLATES).toHaveLength(9);
    for (const template of TEMPLATES) expect(normalizeDesign({ template }).template).toBe(template);
  });
  it.each(["winter_wreath", "candlelight", "snowflakes", "starlight", "golden_pine"] as const)("%s shows event details without an extra opening step", (template) => {
    expect(templateNeedsOpening(template)).toBe(false);
    expect(templateNeedsOpening(normalizeDesign({ template }).template)).toBe(false);
  });
  it("golden pine always keeps its own green frame", () => {
    expect(normalizeDesign({ template: "golden_pine", scheme: "ivory", accent: "burgundy" })).toMatchObject({ scheme: "emerald", accent: "champagne" });
  });
  it("only the envelope and gift box require opening", () => {
    expect(TEMPLATES.filter(templateNeedsOpening)).toEqual(["magic_envelope", "gift_box"]);
  });
});
