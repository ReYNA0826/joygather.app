export type EffectsLevel = "full" | "soft" | "minimal";

export const EFFECTS_LEVELS: EffectsLevel[] = ["full", "soft", "minimal"];

export function isEffectsLevel(value: unknown): value is EffectsLevel {
  return value === "full" || value === "soft" || value === "minimal";
}

/** A saved choice wins; otherwise visitors who prefer reduced motion start at Minimal. */
export function resolveInitialEffects(stored: string | null, prefersReducedMotion: boolean): EffectsLevel {
  if (isEffectsLevel(stored)) return stored;
  return prefersReducedMotion ? "minimal" : "full";
}

/** What each level allows. */
export function effectsCapabilities(level: EffectsLevel) {
  return {
    particles: level === "full",
    parallax: level === "full",
    movement: level !== "minimal",
  };
}
