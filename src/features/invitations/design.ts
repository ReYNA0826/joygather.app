export const TEMPLATES = ["magic_envelope", "gift_box", "golden_ticket", "luxury", "winter_wreath", "candlelight", "snowflakes", "starlight", "golden_pine"] as const;
export type TemplateId = (typeof TEMPLATES)[number];
export const SCHEMES = ["emerald", "burgundy", "midnight", "ivory"] as const;
export type Scheme = (typeof SCHEMES)[number];
export const ACCENTS = ["champagne", "snow", "burgundy"] as const;
export type Accent = (typeof ACCENTS)[number];

export interface InvitationDesign {
  template: TemplateId;
  scheme: Scheme;
  accent: Accent;
  headline: string;
  message: string;
  closing: string;
}

export const LIMITS = { headline: 80, message: 400, closing: 80 } as const;

export const DEFAULT_SCHEME: Record<TemplateId, Scheme> = {
  magic_envelope: "emerald",
  gift_box: "burgundy",
  golden_ticket: "midnight",
  luxury: "ivory",
  winter_wreath: "emerald",
  candlelight: "burgundy",
  snowflakes: "midnight",
  starlight: "ivory",
  golden_pine: "emerald",
};

/** Only these two designs have an opening step; every other card shows its details immediately. */
export function templateNeedsOpening(template: TemplateId) {
  return template === "magic_envelope" || template === "gift_box";
}

/** Accents that keep text readable (WCAG AA) on each background. Champagne never sits on ivory. */
export const ALLOWED_ACCENTS: Record<Scheme, Accent[]> = {
  emerald: ["champagne", "snow"],
  burgundy: ["champagne", "snow"],
  midnight: ["champagne", "snow"],
  ivory: ["burgundy"],
};

const pick = <T extends string>(list: readonly T[], v: unknown, fallback: T): T => (list.includes(v as T) ? (v as T) : fallback);
const text = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");

/** Turns any stored/edited value into a valid, readable design. */
export function normalizeDesign(raw: unknown): InvitationDesign {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const template = pick(TEMPLATES, r["template"], "magic_envelope");
  // Golden pine is drawn on its own green photo frame, so its background colour is fixed.
  const scheme = template === "golden_pine" ? "emerald" : pick(SCHEMES, r["scheme"], DEFAULT_SCHEME[template]);
  const allowed = ALLOWED_ACCENTS[scheme];
  const accent = pick(allowed, r["accent"], allowed[0]!);
  return {
    template, scheme, accent,
    headline: text(r["headline"], LIMITS.headline),
    message: text(r["message"], LIMITS.message),
    closing: text(r["closing"], LIMITS.closing),
  };
}

/** Switching template resets the colours to that template's default so it always looks intended. */
export function withTemplate(d: InvitationDesign, template: TemplateId): InvitationDesign {
  return normalizeDesign({ ...d, template, scheme: DEFAULT_SCHEME[template], accent: undefined });
}

export function sameDesign(a: InvitationDesign | null, b: InvitationDesign | null) {
  return JSON.stringify(a) === JSON.stringify(b);
}
