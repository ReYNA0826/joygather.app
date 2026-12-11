/** Brand color tokens every seasonal theme must define, as HSL triplets ("165 57% 15%"). */
export type ColorToken =
  | "emerald-deep"
  | "forest"
  | "burgundy"
  | "champagne"
  | "ivory"
  | "midnight"
  | "snow";

export type AmbientEffect = "snow" | "gold-dust" | "none";

export interface SeasonTheme {
  id: string;
  /** i18n key in the common namespace, e.g. "season.christmas". */
  nameKey: string;
  colors: Record<ColorToken, string>;
  fonts: { display: string; sans: string };
  effects: { ambient: AmbientEffect; accent: AmbientEffect };
}
