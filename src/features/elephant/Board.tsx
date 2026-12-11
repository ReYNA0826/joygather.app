import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import type { TFunction } from "i18next";
import { Gift, Lock, PackageOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useEffects } from "@/design-system/effects/effects-provider";
import { cn } from "@/lib/utils";
import { openBlock, remainingMs, stealBlock, stealsLeft, type WeEvent, type WeGame, type WeGift, type WePlayer, type WeSnapshot } from "./rules";

export function nameOf(players: WePlayer[], id: string | null | undefined): string {
  return players.find((p) => p.id === id)?.name ?? "—";
}

/** Seconds left on the turn, re-rendered 4×/s from the server deadline. */
export function useRemaining(game: Pick<WeGame, "status" | "turn_deadline" | "paused_remaining_ms"> | undefined, offset: number) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 250); return () => clearInterval(id); }, []);
  if (!game) return null;
  const ms = remainingMs(game, offset, now);
  return ms == null ? null : Math.ceil(ms / 1000);
}

export function TimerBadge({ seconds, total, big = false }: { seconds: number | null; total: number; big?: boolean }) {
  const { t } = useTranslation("elephant");
  if (seconds == null) return null;
  const low = seconds <= 10;
  return (
    <div role="timer" aria-label={`${t("screen.timer")}: ${seconds}`} className={cn("rounded-xl border px-3 py-1 font-mono tabular-nums", low ? "border-burgundy bg-burgundy/30 text-ivory" : "border-champagne/50 text-champagne", big ? "text-[clamp(3rem,9vh,7rem)] leading-none" : "text-2xl")}>
      {String(Math.floor(seconds / 60)).padStart(1, "0")}:{String(seconds % 60).padStart(2, "0")}
      <span className="sr-only"> / {total}</span>
    </div>
  );
}

type Mode = "player" | "host" | "screen";
interface BoardProps {
  snap: WeSnapshot; mode: Mode; busy?: boolean; photos?: Record<string, string>;
  onOpen?: (g: WeGift) => void; onSteal?: (g: WeGift) => void; onSwap?: (g: WeGift) => void;
}

export function GiftBoard({ snap, mode, busy = false, photos = {}, onOpen, onSteal, onSwap }: BoardProps) {
  const { t } = useTranslation("elephant");
  const { movement } = useEffects();
  const big = mode === "screen";
  const final = snap.game.status === "final_swap";
  // Big screen with many gifts (e.g. 30+ players): fit every box on one 16:9 screen without scrolling.
  const dense = big && snap.gifts.length > 12;
  const cols = dense ? Math.ceil(Math.sqrt(snap.gifts.length * 1.6)) : 0;
  return (
    <ul className={cn("grid gap-3", dense ? "h-full gap-[1vh]" : big ? "grid-cols-[repeat(auto-fill,minmax(14rem,1fr))] gap-4" : "grid-cols-2 sm:grid-cols-3 lg:grid-cols-4")}
      style={dense ? { gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, gridAutoRows: "minmax(0, 1fr)" } : undefined} aria-label={t("play.board")}>
      {snap.gifts.map((g) => {
        const owner = g.owner_id ? nameOf(snap.players, g.owner_id) : null;
        const mine = snap.me != null && g.owner_id === snap.me;
        const ob = openBlock(snap, g); const sb = stealBlock(snap, g);
        const Icon = g.status === "closed" ? Gift : g.status === "locked" ? Lock : PackageOpen;
        return (
          <li key={g.id} className={cn("flex flex-col rounded-2xl border p-3", movement && "transition-colors duration-500",
            g.status === "closed" ? "border-champagne/40 bg-forest" : g.status === "locked" ? "border-burgundy bg-burgundy/25" : "border-ivory/30 bg-background/50",
            mine && "ring-2 ring-champagne", big && (dense ? "min-h-0 overflow-hidden rounded-xl p-[0.8vh]" : "p-4"))}>
            <div className="flex items-center justify-between gap-2">
              <span className={cn("font-heading leading-none text-ivory", dense ? "text-[clamp(1.25rem,3.6vh,2.5rem)]" : big ? "text-4xl" : "text-xl")}>#{g.number}</span>
              <Icon className={cn("shrink-0", dense ? "size-[3vh]" : big ? "size-10" : "size-5", g.status === "locked" ? "text-ivory" : "text-champagne")} aria-hidden />
            </div>
            <p className={cn("mt-1 font-semibold uppercase tracking-wide", dense && g.status !== "closed" && "sr-only", dense ? "text-[clamp(0.75rem,1.6vh,1.1rem)] text-ivory" : big ? "text-xl text-ivory" : "text-xs text-muted-foreground")}>{t(`gift.${g.status}`)}</p>
            {g.status !== "closed" && (
              <>
                {photos[g.id] && !dense && <img src={photos[g.id]} alt={g.description ?? t("gift.mystery")} className="mt-2 aspect-square w-full rounded-lg object-cover" loading="lazy" />}
                <p className={cn("mt-1 min-w-0 text-ivory", dense ? "truncate py-px leading-normal text-[clamp(0.8rem,1.8vh,1.25rem)]" : big ? "break-words text-2xl" : "break-words text-sm")}>{g.description ?? t("gift.mystery")}</p>
                <p className={cn("min-w-0 truncate", dense ? "py-px leading-normal text-[clamp(0.9rem,2vh,1.4rem)] font-semibold text-champagne" : big ? "text-2xl font-semibold text-champagne" : "text-sm text-champagne")}>{mine ? t("play.you") : t("gift.owner", { name: owner })}</p>
                {g.status === "open" && !big && <p className="text-xs text-muted-foreground">{t("gift.stealsLeft", { count: stealsLeft(g, snap.game.max_steals) })}</p>}
              </>
            )}
            {mode === "player" && (
              <div className="mt-auto pt-3">
                {final ? (
                  g.status !== "closed" && !mine && <ActionButton label={t("play.swap")} reason={sb} busy={busy} onClick={() => onSwap?.(g)} />
                ) : g.status === "closed" ? (
                  <ActionButton label={t("play.open")} reason={ob} busy={busy} onClick={() => onOpen?.(g)} />
                ) : !mine && (
                  <ActionButton label={t("play.steal")} reason={sb} busy={busy} onClick={() => onSteal?.(g)} variant="outline" />
                )}
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

function ActionButton({ label, reason, busy, onClick, variant = "default" }: { label: string; reason: string | null; busy: boolean; onClick: () => void; variant?: "default" | "outline" }) {
  const { t } = useTranslation("elephant");
  return (
    <div>
      <Button type="button" variant={variant} className={cn("min-h-11 w-full", variant === "outline" && "bg-transparent")} disabled={reason != null || busy} onClick={onClick}>{label}</Button>
      {reason && <p className="mt-1 text-center text-xs text-muted-foreground">{t(`reason.${reason}`)}</p>}
    </div>
  );
}

export function eventText(t: TFunction<"elephant">, e: WeEvent, snap: WeSnapshot) {
  const n = snap.gifts.find((g) => g.id === e.gift_id)?.number ?? "?";
  return t(`event.${e.kind}`, { actor: nameOf(snap.players, e.actor_id), from: nameOf(snap.players, e.from_id), n });
}

export function StealHistory({ snap }: { snap: WeSnapshot }) {
  const { t } = useTranslation("elephant");
  const steals = snap.events.filter((e) => e.kind === "steal" || e.kind === "final_swap");
  return (
    <section aria-labelledby="we-history" className="rounded-2xl border border-border bg-card/50 p-4">
      <h2 id="we-history" className="text-lg text-ivory">{t("play.history")}</h2>
      {steals.length === 0 ? <p className="mt-2 text-sm text-muted-foreground">{t("play.noHistory")}</p> : (
        <ol className="mt-2 space-y-1 text-sm text-ivory">{steals.map((e) => <li key={e.id}>{eventText(t, e, snap)}</li>)}</ol>
      )}
    </section>
  );
}

export function Summary({ snap }: { snap: WeSnapshot }) {
  const { t } = useTranslation("elephant");
  const players = [...snap.players].sort((a, b) => (a.seat ?? 99) - (b.seat ?? 99));
  return (
    <section aria-labelledby="we-summary" className="glow-warm rounded-2xl border border-champagne/50 bg-card/60 p-5">
      <h2 id="we-summary" className="text-2xl text-ivory">{t("play.summary")}</h2>
      <ul className="mt-3 divide-y divide-border">
        {players.map((p) => {
          const g = snap.gifts.find((x) => x.owner_id === p.id);
          return (
            <li key={p.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 py-2">
              <span className="min-w-0 truncate text-ivory">{p.name}{p.id === snap.me ? ` (${t("play.you")})` : ""}</span>
              <span className="text-right text-champagne">{g ? `#${g.number} · ${g.description ?? t("gift.mystery")}` : t("play.nothing")}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
