import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { GiftBox } from "@/design-system/components/GiftBox";
import { useEffects } from "@/design-system/effects/effects-provider";
import { cn } from "@/lib/utils";
import {
  buildGiftSceneUrl,
  giftSceneOrigin,
  hasWebGL,
  parseSceneMessage,
  type GiftBackground,
  type GiftState,
  isFromSceneFrame,
} from "./spline-protocol";

export interface MagicGiftBoxHandle {
  open(): void;
  reset(): void;
}

export interface MagicGiftBoxCallbacks {
  onReady?: () => void;
  onStateChange?: (state: GiftState) => void;
  onOpening?: () => void;
  onCelebration?: () => void;
  onOpen?: () => void;
  onResetting?: () => void;
  onIdle?: () => void;
  onError?: (reason: string) => void;
  /** Lab logging only: every message from our iframe or the Spline origin, accepted or not. */
  onRaw?: (m: { at: number; origin: string; fromOurFrame: boolean; data: unknown }) => void;
}

export interface MagicGiftBoxProps extends MagicGiftBoxCallbacks {
  background?: GiftBackground;
  /** Overrides for the default i18n labels. */
  labels?: Partial<{ ariaLabel: string; loading: string; error: string }>;
  /** Shown by the fallback GiftBox when it opens. */
  fallbackContent?: ReactNode;
  className?: string;
}

const READY_TIMEOUT_MS = 15_000;
type Phase = "probing" | "loading" | "ready" | "error" | "fallback";

export const MagicGiftBox = forwardRef<MagicGiftBoxHandle, MagicGiftBoxProps>(function MagicGiftBox(
  { background = "emerald", labels, fallbackContent, className, ...cb },
  ref,
) {
  const { t } = useTranslation();
  const { level, ready: effectsReady } = useEffects();
  const frameRef = useRef<HTMLIFrameElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const cbRef = useRef(cb);
  cbRef.current = cb;
  const [phase, setPhase] = useState<Phase>("probing");
  const [state, setState] = useState<GiftState>("idle");
  const stateRef = useRef<GiftState>("idle");
  const [visible, setVisible] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [src, setSrc] = useState<string | null>(null);

  const ariaLabel = labels?.ariaLabel ?? t("spline.gift.ariaLabel");
  const loadingLabel = labels?.loading ?? t("spline.gift.loading");
  const errorLabel = labels?.error ?? t("spline.gift.error");

  const applyState = useCallback((s: GiftState) => {
    stateRef.current = s;
    setState(s);
    const c = cbRef.current;
    c.onStateChange?.(s);
    if (s === "opening") c.onOpening?.();
    else if (s === "celebration") c.onCelebration?.();
    else if (s === "open") c.onOpen?.();
    else if (s === "resetting") c.onResetting?.();
    else c.onIdle?.();
  }, []);

  const fail = useCallback((reason: string) => {
    setPhase("error");
    cbRef.current.onError?.(reason);
  }, []);

  // WebGL probe first.
  useEffect(() => {
    setPhase(hasWebGL() ? "loading" : "fallback");
  }, []);

  // Build the scene URL in the browser once effects preferences are known.
  useEffect(() => {
    if (!effectsReady) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setSrc(buildGiftSceneUrl({ parentOrigin: window.location.origin, background, level, reducedMotion: reduced }));
  }, [effectsReady, background, level]);

  // Only keep the iframe mounted while on screen (battery).
  useEffect(() => {
    const el = boxRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }
    const io = new IntersectionObserver(([entry]) => setVisible(Boolean(entry?.isIntersecting)), { rootMargin: "100px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const frameMounted = (phase === "loading" || phase === "ready") && visible && src !== null;

  // Messages from the scene + ready timeout.
  useEffect(() => {
    if (!frameMounted) return;
    setPhase("loading");
    stateRef.current = "idle";
    setState("idle");
    const timer = window.setTimeout(() => fail("timeout"), READY_TIMEOUT_MS);
    const onMessage = (e: MessageEvent) => {
      const win = frameRef.current?.contentWindow ?? null;
      if ((win !== null && isFromSceneFrame(e.source, win)) || e.origin === giftSceneOrigin()) cbRef.current.onRaw?.({ at: Date.now(), origin: e.origin, fromOurFrame: win !== null && isFromSceneFrame(e.source, win), data: e.data });
      const msg = parseSceneMessage(e, frameRef.current?.contentWindow);
      if (!msg) return;
      if (msg.type === "ready") {
        window.clearTimeout(timer);
        setPhase("ready");
        cbRef.current.onReady?.();
      } else if (msg.type === "state") applyState(msg.state);
      else {
        window.clearTimeout(timer);
        fail(msg.message);
      }
    };
    window.addEventListener("message", onMessage);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("message", onMessage);
    };
    // attempt re-runs this after Retry
  }, [frameMounted, attempt, applyState, fail]);

  const send = useCallback((msg: Record<string, unknown>) => {
    cbRef.current.onRaw?.({ at: Date.now(), origin: "→ sent", fromOurFrame: true, data: msg });
    frameRef.current?.contentWindow?.postMessage(msg, giftSceneOrigin());
  }, []);

  const open = useCallback(() => {
    if (stateRef.current !== "idle") return; // no double open
    send({ type: "joygather:open" });
  }, [send]);
  const reset = useCallback(() => send({ type: "joygather:reset" }), [send]);

  useImperativeHandle(ref, () => ({ open, reset }), [open, reset]);

  const retry = () => {
    setAttempt((a) => a + 1);
    setPhase("loading");
  };

  // Fallback: the existing SVG/CSS GiftBox, firing the same callbacks.
  if (phase === "fallback" || phase === "error") {
    return (
      <div className={cn("flex flex-col items-center gap-4", className)}>
        {phase === "error" && (
          <div role="alert" className="flex flex-col items-center gap-2 text-center text-sm text-muted-foreground">
            <p>{errorLabel}</p>
            <Button onClick={retry} variant="outline" className="min-h-11 bg-transparent">{t("spline.gift.retry")}</Button>
          </div>
        )}
        <GiftBox
          label={ariaLabel}
          onOpen={() => {
            applyState("opening");
            applyState("open");
          }}
        >
          {fallbackContent ?? <span className="font-heading text-xl">🎁</span>}
        </GiftBox>
      </div>
    );
  }

  return (
    <div role="group" aria-label={ariaLabel} className={cn("mx-auto w-full max-w-[520px]", className)}>
      <div ref={boxRef} className="relative aspect-[3/4] w-full overflow-hidden rounded-2xl bg-forest">
        {frameMounted && (
          <iframe
            key={attempt}
            ref={frameRef}
            src={src}
            title={ariaLabel}
            allow="autoplay"
            loading="lazy"
            className="absolute inset-0 h-full w-full border-0"
          />
        )}
        {!frameMounted && <div className="glow-warm absolute inset-0" aria-hidden />}
        {phase === "loading" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-forest/80 text-ivory">
            <Loader2 className="size-8 animate-spin text-champagne" aria-hidden />
            <p className="text-sm">{loadingLabel}</p>
          </div>
        )}
      </div>
      <div className="mt-4 flex flex-wrap justify-center gap-3">
        <Button onClick={open} disabled={phase !== "ready" || state !== "idle"} className="min-h-11 min-w-11">{t("spline.gift.open")}</Button>
        <Button variant="outline" onClick={reset} disabled={phase !== "ready" || state !== "open"} className="min-h-11 min-w-11 bg-transparent">{t("spline.gift.reset")}</Button>
      </div>
      <p aria-live="polite" className="sr-only">
        {phase === "ready" ? t(`spline.gift.state.${state}`) : loadingLabel}
      </p>
    </div>
  );
});
