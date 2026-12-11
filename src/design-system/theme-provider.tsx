import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { DEFAULT_THEME_ID, themes, type SeasonTheme } from "./themes";

const STORAGE_KEY = "jg-season";

interface ThemeContextValue {
  theme: SeasonTheme;
  setThemeId: (id: string) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [themeId, setThemeIdState] = useState(DEFAULT_THEME_ID);

  useEffect(() => {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored && themes[stored]) setThemeIdState(stored);
  }, []);

  const theme = themes[themeId] ?? themes[DEFAULT_THEME_ID]!;

  useEffect(() => {
    const root = document.documentElement;
    for (const [token, hsl] of Object.entries(theme.colors)) {
      root.style.setProperty(`--${token}`, `hsl(${hsl})`);
    }
    root.style.setProperty("--font-display-family", theme.fonts.display);
    root.style.setProperty("--font-sans-family", theme.fonts.sans);
    root.dataset["season"] = theme.id;
  }, [theme]);

  const value = useMemo<ThemeContextValue>(
    () => ({
      theme,
      setThemeId: (id) => {
        if (!themes[id]) return;
        setThemeIdState(id);
        window.localStorage.setItem(STORAGE_KEY, id);
      },
    }),
    [theme],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used inside ThemeProvider");
  return ctx;
}
