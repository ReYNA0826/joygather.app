import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { useTranslation } from "react-i18next";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { publicUrl } from "@/lib/site";
import { useScreenState } from "./api";
import { JollyCorner } from "./JollyCorner";
import { VariantDisplay } from "./VariantDisplay";
import { GiftBoard, TimerBadge, nameOf, useRemaining } from "./Board";

/** 16:9 TV view: current turn + timer, gift board, and QR + code while players arrive. Nothing else. */
export function ScreenPage({ code }: { code: string }) {
  const { t } = useTranslation("elephant");
  const q = useScreenState(code);
  const snap = q.data;
  const seconds = useRemaining(snap?.game, snap?.offset ?? 0);
  const joinCode = snap?.game.status === "lobby" ? snap.game.join_code : null;
  const [qr, setQr] = useState<string | null>(null);
  useEffect(() => {
    if (!joinCode) { setQr(null); return; }
    void QRCode.toDataURL(publicUrl(`/we/join?code=${joinCode}`), { margin: 1, width: 600, color: { dark: "#101B35", light: "#FFFFFF" } }).then(setQr).catch(() => setQr(null));
  }, [joinCode]);

  const retry = () => void q.refetch();
  if (q.isPending) return <div role="status" className="flex min-h-screen items-center justify-center bg-midnight"><Loader2 className="size-10 animate-spin text-champagne" aria-hidden /><span className="sr-only">{t("loading")}</span></div>;
  // A failed request is not an invalid link: offer a retry instead of claiming the code is wrong.
  if (q.isError && !snap) return (
    <div role="alert" className="flex min-h-screen flex-col items-center justify-center gap-6 bg-midnight p-10 text-center text-ivory">
      <p className="text-3xl">{t("screen.loadError")}</p>
      <Button onClick={retry} disabled={q.isFetching} size="lg">{t("screen.retry")}</Button>
    </div>
  );
  if (!snap) return <div role="alert" className="flex min-h-screen items-center justify-center bg-midnight p-10 text-center text-3xl text-ivory">{t("screen.invalid")}</div>;
  const stale = q.isError;
  const g = snap.game;
  const turn = g.status === "lobby" ? t("screen.waiting", { count: snap.players.length })
    : g.status === "finished" ? t("play.finished") : g.status === "paused" ? t("play.paused")
    : g.status === "final_swap" ? t("play.finalOf", { name: nameOf(snap.players, g.current_player_id) })
    : t("play.turnOf", { name: nameOf(snap.players, g.current_player_id) });

  return (
    <div className="relative flex h-screen flex-col overflow-hidden bg-midnight p-[3vh] text-ivory">
      {stale && (
        <div role="alert" className="mb-[2vh] flex items-center justify-between gap-4 rounded-xl border border-burgundy bg-burgundy/30 px-4 py-2 text-[clamp(1rem,2.2vh,1.5rem)]">
          <span>{t("screen.stale")}</span>
          <Button onClick={retry} disabled={q.isFetching} variant="secondary">{t("screen.retry")}</Button>
        </div>
      )}
      <header className="flex items-center justify-between gap-6 border-b border-ivory/20 pb-[2vh]">
        <div className="min-w-0">
          <p className="truncate text-[clamp(1.25rem,2.5vh,2rem)] text-champagne">{g.name}</p>
          <h1 aria-live="polite" className="truncate font-heading text-[clamp(2.5rem,7vh,6rem)] leading-tight">{turn}</h1>
        </div>
        <TimerBadge seconds={seconds} total={g.turn_seconds} big />
      </header>
      <VariantDisplay g={g} tv stale={stale} />
      <div className="flex min-h-0 flex-1 gap-[3vh] pt-[3vh]">
        <div className="min-w-0 flex-1 overflow-hidden"><div className={stale ? "opacity-50" : undefined}><GiftBoard snap={snap} mode="screen" /></div></div>
        {joinCode && (
          <aside className="flex w-[30vw] max-w-md shrink-0 flex-col items-center justify-center gap-4 rounded-3xl border border-champagne/60 bg-ivory/5 p-6 text-center">
            <p className="text-[clamp(1.5rem,3.5vh,2.5rem)]">{t("screen.join")}</p>
            {qr && <img src={qr} alt={t("screen.join")} className="w-full max-w-xs rounded-xl bg-snow p-2" />}
            <p className="text-[clamp(1rem,2.5vh,1.75rem)] text-champagne">{t("screen.code")}</p>
            <p className="font-mono text-[clamp(2.5rem,7vh,5rem)] leading-none tracking-[0.12em]">{joinCode}</p>
          </aside>
        )}
      </div>
      <JollyCorner snap={snap} />
    </div>
  );
}
