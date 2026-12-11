import { christmas } from "./christmas";
import type { SeasonTheme } from "./types";

/** Active themes. A new season is a new data file registered here. */
export const themes: Record<string, SeasonTheme> = { christmas };

export const DEFAULT_THEME_ID = "christmas";

/** Seasons shown in the selector; only those with a theme above can be chosen. */
export const seasons: { id: string; nameKey: string }[] = [
  { id: "christmas", nameKey: "season.christmas" },
  { id: "valentine", nameKey: "season.valentine" },
  { id: "birthday", nameKey: "season.birthday" },
  { id: "halloween", nameKey: "season.halloween" },
];

export type { SeasonTheme } from "./types";
