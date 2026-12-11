import type { SeasonTheme } from "./types";

export const christmas: SeasonTheme = {
  id: "christmas",
  nameKey: "season.christmas",
  colors: {
    "emerald-deep": "165 57% 15%", // #103B30
    forest: "161 54% 20%", // #174D3C
    burgundy: "346 60% 34%", // #8C233C
    champagne: "41 69% 73%", // #E9CA89
    ivory: "37 100% 96%", // #FFF8ED
    midnight: "222 54% 14%", // #101B35
    snow: "0 0% 100%", // #FFFFFF
  },
  fonts: {
    display: '"Playfair Display", Georgia, "Times New Roman", serif',
    sans: '"Plus Jakarta Sans", system-ui, -apple-system, "Segoe UI", sans-serif',
  },
  effects: { ambient: "snow", accent: "gold-dust" },
};
