import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { JOLLY_URL, jollyHello, jollyReset, parseJollyMessage, type JollyAnimation, type JollyIncoming, type JollyOutgoing } from "./jolly-protocol";
import { useSplineFrame, type RawSceneMessage } from "./use-spline-frame";
import { JollyPlayback, JOLLY_ANIMATION_TIMEOUT_MS } from "./jolly-playback";

export interface JollyHandle { play(name: JollyAnimation): boolean; reset(): boolean }
export interface JollyProps {
  onReady?: (m: Extract<JollyIncoming, { kind: "ready" }>) => void;
  onEvent?: (m: JollyIncoming) => void;
  onSent?: (m: JollyOutgoing) => void;
  onRaw?: (m: RawSceneMessage) => void;
  /** "silent": render nothing on failure (big screen stays exactly as without Jolly). */
  fallback?: "drawn" | "silent";
  className?: string;
}

/** Jolly mascot, self-hosted scene with our own animations. Reacts only to events the app already decided. */
export const JollyScene = forwardRef<JollyHandle, JollyProps>(function JollyScene({ fallback = "drawn", className, ...cb }, ref) {
  const { t } = useTranslation();
  const cbRef = useRef(cb);
  cbRef.current = cb;
  const [last, setLast] = useState<string | null>(null);
  const [live, setLive] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const motion = () => f.level !== "minimal" && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const [playback] = useState(() => new JollyPlayback(message => {
    out(message);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => playback.cancel(), JOLLY_ANIMATION_TIMEOUT_MS);
  }));
  const f = useSplineFrame({
    baseUrl: JOLLY_URL,
    origin: "self",
    isReady: (e, w) => parseJollyMessage(e, w)?.kind === "ready",
    onRaw: (m) => cbRef.current.onRaw?.(m),
    onLoad: () => out(jollyHello()),
    onMessage: (e, w) => {
      const m = parseJollyMessage(e, w);
      if (!m) return;
      cbRef.current.onEvent?.(m);
      if (m.kind === "ready") {
        if (motion()) playback.setReady(true); else playback.clear();
        cbRef.current.onReady?.(m);
      }
      if (m.kind === "animationEnd" && playback.finish(m.id)) {
        // finish may start the one pending reaction; its timer is installed by the sender.
        if (timer.current && m.id === activeId.current) { clearTimeout(timer.current); timer.current = null; }
      }
      if (m.kind === "rejected") { playback.cancel(); if (timer.current) clearTimeout(timer.current); }
      if (m.kind === "animationStart") setLive(t("spline.jolly.playing", { name: m.animation }));
    },
  });
  const postRef = useRef(f.post);
  const activeId = useRef<string | null>(null);
  postRef.current = f.post;
  const out = (m: JollyOutgoing) => { if (m.type === "play") activeId.current = m.id; postRef.current(m); cbRef.current.onSent?.(m); };
  useEffect(() => {
    if (f.phase !== "ready" || !f.mounted) playback.setReady(false);
    if (f.phase === "error" || f.phase === "fallback" || !motion()) playback.clear();
    else if (f.phase === "ready" && f.mounted) playback.setReady(true);
  }, [f.phase, f.level, f.mounted, playback]);
  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const change = () => { if (media.matches) { playback.clear(); if (timer.current) clearTimeout(timer.current); } };
    media.addEventListener("change", change);
    // Pending reactions have no async driver. Keep them through development effect replay;
    // a genuine unmount removes listeners/timer and discards this instance naturally.
    return () => { media.removeEventListener("change", change); if (timer.current) clearTimeout(timer.current); };
  }, [playback]);

  useImperativeHandle(ref, () => ({
    play: (name) => {
      setLast(name);
      if (!motion() || f.phase === "error" || f.phase === "fallback") return false;
      return playback.request(name);
    },
    reset: () => {
      if (f.phase !== "ready") return false;
      playback.clear(); if (timer.current) clearTimeout(timer.current);
      out(jollyReset());
      if (motion()) playback.setReady(true);
      return true;
    },
  }), [f.phase, f.level, playback]);

  if (f.phase === "fallback" || f.phase === "error") {
    if (fallback === "silent") return null;
    return (
      <div className={cn("mx-auto flex w-full max-w-[520px] flex-col items-center gap-3 rounded-2xl border border-champagne/40 bg-forest p-6 text-center", className)}>
        {f.phase === "error" && (
          <div role="alert" className="flex flex-col items-center gap-2 text-sm text-muted-foreground">
            <p>{t("spline.jolly.error")}</p>
            <Button variant="outline" onClick={f.retry} className="min-h-11 bg-transparent">{t("spline.jolly.retry")}</Button>
          </div>
        )}
        <p className="font-heading text-xl text-ivory">{t("spline.jolly.fallback")}</p>
        {last && <p aria-live="polite" className="text-champagne">{t("spline.jolly.playing", { name: last })}</p>}
      </div>
    );
  }
  return (
    <div role="group" aria-label={t("spline.jolly.ariaLabel")} className={cn("mx-auto w-full max-w-[520px]", className)}>
      <div ref={f.boxRef} className="relative aspect-square w-full overflow-hidden rounded-2xl">
        {f.mounted && f.src && <iframe key={f.attempt} ref={f.frameRef} src={f.src} title={t("spline.jolly.ariaLabel")} allow="autoplay" loading="lazy" className="absolute inset-0 h-full w-full border-0" />}
        {f.phase === "loading" && fallback === "drawn" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-forest/80 text-ivory">
            <Loader2 className="size-8 animate-spin text-champagne" aria-hidden />
            <p className="text-sm">{t("spline.jolly.loading")}</p>
          </div>
        )}
      </div>
      <p aria-live="polite" className="sr-only">{live}</p>
    </div>
  );
});
