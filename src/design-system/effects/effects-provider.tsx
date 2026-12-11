import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { playChime } from "@/lib/sound";
import { effectsCapabilities, resolveInitialEffects, type EffectsLevel } from "./effects-prefs";

const LEVEL_KEY = "jg-effects";
const SOUND_KEY = "jg-sound";

interface EffectsContextValue {
  level: EffectsLevel;
  setLevel: (level: EffectsLevel) => void;
  sound: boolean;
  setSound: (on: boolean) => void;
  /** False until saved preferences are read in the browser; particles wait for it. */
  ready: boolean;
  particles: boolean;
  parallax: boolean;
  movement: boolean;
  play: (kind?: "open" | "sparkle") => void;
}

const EffectsContext = createContext<EffectsContextValue | null>(null);

export function EffectsProvider({ children }: { children: ReactNode }) {
  const [level, setLevelState] = useState<EffectsLevel>("soft");
  const [sound, setSoundState] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setLevelState(resolveInitialEffects(window.localStorage.getItem(LEVEL_KEY), reduced));
    setSoundState(window.localStorage.getItem(SOUND_KEY) === "on");
    setReady(true);
  }, []);

  useEffect(() => {
    document.documentElement.dataset["effects"] = level;
  }, [level]);

  const value = useMemo<EffectsContextValue>(() => {
    const caps = effectsCapabilities(level);
    return {
      level,
      sound,
      ready,
      ...caps,
      setLevel: (next) => {
        setLevelState(next);
        window.localStorage.setItem(LEVEL_KEY, next);
      },
      setSound: (on) => {
        setSoundState(on);
        window.localStorage.setItem(SOUND_KEY, on ? "on" : "off");
        if (on) playChime("sparkle");
      },
      play: (kind = "open") => {
        if (sound) playChime(kind);
      },
    };
  }, [level, sound, ready]);

  return <EffectsContext.Provider value={value}>{children}</EffectsContext.Provider>;
}

export function useEffects() {
  const ctx = useContext(EffectsContext);
  if (!ctx) throw new Error("useEffects must be used inside EffectsProvider");
  return ctx;
}
