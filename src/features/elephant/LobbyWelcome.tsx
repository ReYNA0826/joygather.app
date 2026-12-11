import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Hand, Snowflake, WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import poster from "@/assets/jolly-lobby-poster.webp.asset.json";
import { JollyScene, type JollyHandle } from "@/design-system/3d/JollyScene";
import { useEffects } from "@/design-system/effects/effects-provider";
import { useTheme } from "@/design-system/theme-provider";
import { isEnabled } from "@/lib/flags";
import { cn } from "@/lib/utils";
import type { LiveSnapshot } from "./api";

/** Per-tab key: a refresh or reconnect never replays the greeting. */
export const lobbyGreetKey = (gameId: string) => `jg-jolly-lobby-greeted:${gameId}`;

/** True only the first time this tab greets this game; storage failure still greets once per mount. */
export function takeLobbyGreeting(gameId: string, storage: Pick<Storage, "getItem" | "setItem"> | null): boolean {
  try {
    if (!storage) return true;
    const key = lobbyGreetKey(gameId);
    if (storage.getItem(key)) return false;
    storage.setItem(key, "1");
    return true;
  } catch { return true; }
}

/**
 * Guest lobby: Jolly (live scene only at Full/Soft with the flag on, otherwise a still portrait rendered from the
 * same scene), real player count and names from the server snapshot. Display only — never changes game state.
 */
export function LobbyWelcome({ snap, offline }: { snap: LiveSnapshot; offline: boolean }) {
  const { t } = useTranslation("elephant");
  const { theme } = useTheme();
  const { level, ready } = useEffects();
  const g = snap.game;
  const me = snap.players.find((p) => p.id === snap.me);
  const [reduced, setReduced] = useState(true);
  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(media.matches);
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);
  const live = ready && !reduced && level !== "minimal" && isEnabled("spline_jolly");
  const jolly = useRef<JollyHandle>(null);
  const greeted = useRef(false);
  const [sceneReady, setSceneReady] = useState(false);
  useEffect(() => { if (!live) setSceneReady(false); }, [live]);

  const onReady = () => {
    setSceneReady(true);
    if (greeted.current) return;
    greeted.current = true;
    let storage: Storage | null = null;
    try { storage = window.sessionStorage; } catch { storage = null; }
    if (takeLobbyGreeting(g.id, storage)) jolly.current?.play("wave");
  };

  return (
    <div className="mx-auto max-w-md px-4 pb-6 pt-4 sm:max-w-2xl">
      <section aria-labelledby="we-lobby-title" className="glow-warm overflow-hidden rounded-3xl border border-champagne/40 bg-emerald-deep/80">
        <div className="grid gap-5 p-5 sm:grid-cols-[minmax(0,260px)_minmax(0,1fr)] sm:items-center sm:p-6">
          <div className="relative mx-auto aspect-square w-[min(68vw,260px)] overflow-hidden rounded-2xl border border-champagne/30 bg-forest">
            <img src={poster.url} alt={live && sceneReady ? "" : t("lobby.jollyAlt")} width={520} height={520} decoding="async" className="absolute inset-0 h-full w-full object-cover" />
            {live && (
              <div className={cn("absolute inset-0 transition-opacity duration-500", sceneReady ? "opacity-100" : "opacity-0")}>
                <JollyScene ref={jolly} fallback="silent" className="max-w-none [&>div]:rounded-none" onReady={onReady} />
              </div>
            )}
          </div>
          <div className="min-w-0 text-center sm:text-left">
            <p className="flex items-center justify-center gap-2 text-xs uppercase tracking-[0.2em] text-champagne sm:justify-start">
              {theme.id === "christmas" && <Snowflake className="size-3.5 shrink-0" aria-hidden />}
              <span className="min-w-0">{t("lobby.eyebrow")}</span>
            </p>
            <h1 id="we-lobby-title" className="mt-2 break-words font-heading text-3xl leading-tight text-ivory">{g.name}</h1>
            <p className="mt-3 text-lg text-ivory">{me ? t("lobby.insideName", { name: me.name }) : t("lobby.inside")}</p>
            <p className="mt-1 text-muted-foreground">{t("lobby.hostSoon")}</p>
            {live && sceneReady && (
              <Button type="button" variant="outline" className="mt-4 min-h-11 rounded-full bg-transparent" onClick={() => jolly.current?.play("wave")}>
                <Hand aria-hidden />{t("lobby.wave")}
              </Button>
            )}
          </div>
        </div>
      </section>

      {offline && <p role="status" className="mt-4 flex items-center justify-center gap-2 text-sm text-champagne"><WifiOff className="size-4" aria-hidden />{t("play.reconnecting")}</p>}

      <section aria-labelledby="we-lobby-players" className="mt-4 rounded-2xl border border-border bg-card/50 p-4">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-3">
          <h2 id="we-lobby-players" className="min-w-0 truncate text-lg text-ivory">{t("play.players")}</h2>
          <p aria-live="polite" className="shrink-0 text-sm text-champagne">{t("lobby.count", { n: snap.players.length, max: g.max_players })}</p>
        </div>
        <ul className="mt-3 flex flex-wrap gap-2">
          {snap.players.map((p) => (
            <li key={p.id} className={cn("max-w-full truncate rounded-full border px-3 py-1.5 text-sm", p.id === snap.me ? "border-champagne text-champagne" : "border-border text-ivory")}>
              {p.name}{p.id === snap.me ? ` (${t("play.you")})` : ""}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
