import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { GAME_CENTER_URL, GameCenterSequencer, parseGameCenterMessage, type GcCommand, type GcIncoming, type GcOutgoing } from "./game-center-protocol";
import { useSplineFrame, type RawSceneMessage } from "./use-spline-frame";

export interface GameCenterHandle {
  /** Sends a display command. Only pass results the server already decided. Returns the message sent, or null if not ready. */
  send(cmd: GcCommand): GcOutgoing | null;
}
export interface GameCenterProps {
  onReady?: (m: Extract<GcIncoming, { event: "ready" }>) => void;
  onEvent?: (m: GcIncoming) => void;
  onFramed?: (component: string) => void;
  onSent?: (m: GcOutgoing) => void;
  onRaw?: (m: RawSceneMessage) => void;
  onUnavailable?: () => void;
  className?: string;
}

/** Spline Game Center (12 pieces). Fallback is a drawn panel; nothing depends on 3D. */
export const GameCenterScene = forwardRef<GameCenterHandle, GameCenterProps>(function GameCenterScene({ className, ...cb }, ref) {
  const { t } = useTranslation();
  const cbRef = useRef(cb);
  cbRef.current = cb;
  const seqRef = useRef(new GameCenterSequencer());
  const seen = useRef(new Set<string>());
  const pendingShow = useRef(new Map<string, string>());
  const [last, setLast] = useState<string | null>(null);
  const [live, setLive] = useState("");

  const f = useSplineFrame({
    baseUrl: GAME_CENTER_URL,
    origin: "self",
    isReady: (e, w) => parseGameCenterMessage(e, w)?.event === "ready",
    onRaw: (m) => cbRef.current.onRaw?.(m),
    onLoad: () => sendRaw({ type: "hello" }),
    onMessage: (e, w) => {
      const m = parseGameCenterMessage(e, w);
      if (!m) return;
      if (m.event !== "ready") {
        const key = `${m.event}|${m.id ?? ""}|${m.seq ?? ""}`;
        if (seen.current.has(key)) return; // same notice delivered via parent and top
        seen.current.add(key);
      }
      cbRef.current.onEvent?.(m);
      if (m.event === "ready") { cbRef.current.onReady?.(m); setLive(t("spline.gameCenter.ready")); }
      if (m.event === "animationDone" && m.id && pendingShow.current.has(m.id)) {
        const c = pendingShow.current.get(m.id) ?? "";
        pendingShow.current.delete(m.id);
        cbRef.current.onFramed?.(c);
        setLive(t("spline.gameCenter.framed", { name: c }));
      }
    },
  });
  const postRef = useRef(f.post);
  postRef.current = f.post;
  useEffect(() => {
    if (f.phase === "fallback" || f.phase === "error") cbRef.current.onUnavailable?.();
  }, [f.phase]);

  const sendRaw = useCallback((cmd: GcCommand): GcOutgoing => {
    const msg = seqRef.current.build(cmd);
    if (cmd.type === "show") pendingShow.current.set(msg.id, cmd.payload.component);
    postRef.current(msg);
    cbRef.current.onSent?.(msg);
    return msg;
  }, []);

  useImperativeHandle(ref, () => ({
    send: (cmd) => {
      const label = "payload" in cmd ? `${cmd.type} ${Object.values(cmd.payload).join(",")}` : cmd.type;
      setLast(label);
      if (f.phase !== "ready" && cmd.type !== "hello") return null;
      return sendRaw(cmd);
    },
  }), [f.phase, sendRaw]);

  if (f.phase === "fallback" || f.phase === "error") {
    return (
      <div className={cn("mx-auto flex w-full max-w-[520px] flex-col items-center gap-3 rounded-2xl border border-champagne/40 bg-forest p-6 text-center", className)}>
        {f.phase === "error" && (
          <div role="alert" className="flex flex-col items-center gap-2 text-sm text-muted-foreground">
            <p>{t("spline.gameCenter.error")}</p>
            <Button variant="outline" onClick={f.retry} className="min-h-11 bg-transparent">{t("spline.gameCenter.retry")}</Button>
          </div>
        )}
        <p className="font-heading text-xl text-ivory">{t("spline.gameCenter.fallback")}</p>
        <p aria-live="polite" className="text-champagne">{last ? t("spline.gameCenter.last", { value: last }) : t("spline.gameCenter.none")}</p>
      </div>
    );
  }
  return (
    <div role="group" aria-label={t("spline.gameCenter.ariaLabel")} className={cn("mx-auto w-full max-w-[520px]", className)}>
      <div ref={f.boxRef} className="relative aspect-[3/4] w-full overflow-hidden rounded-2xl bg-forest">
        {f.mounted && f.src && <iframe key={f.attempt} ref={f.frameRef} src={f.src} title={t("spline.gameCenter.ariaLabel")} allow="autoplay" loading="lazy" className="absolute inset-0 h-full w-full border-0" />}
        {f.phase === "loading" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-forest/80 text-ivory">
            <Loader2 className="size-8 animate-spin text-champagne" aria-hidden />
            <p className="text-sm">{t("spline.gameCenter.loading")}</p>
          </div>
        )}
      </div>
      <p aria-live="polite" className="sr-only">{live}</p>
    </div>
  );
});
