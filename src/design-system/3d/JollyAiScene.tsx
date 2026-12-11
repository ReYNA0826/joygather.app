import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import { isEnabled } from "@/lib/flags";
import {
  JOLLY_AI_URL,
  isJollyAiLoop,
  jollyAiFestive,
  jollyAiHello,
  jollyAiLevel,
  jollyAiState,
  parseJollyAiMessage,
  type JollyAiIncoming,
  type JollyAiOutgoing,
  type JollyAiState,
} from "./jolly-ai-protocol";
import { useSplineFrame } from "./use-spline-frame";

export interface JollyAiHandle {
  /** One-shot gesture (blink, greeting, excited, celebrating, farewell). Returns false when nothing was sent. */
  play(name: JollyAiState): boolean;
  /** Voice loudness 0–1 for the mouth light while speaking. */
  setLevel(value: number): void;
}
export interface JollyAiProps {
  /** Mood to hold: idle, listening, thinking, speaking or helping. Decided by the app (voice/chat), never by the scene. */
  state?: JollyAiState;
  /** Christmas accessories (hat). Off = Jolly for the rest of the year. */
  festive?: boolean;
  /** Still image shown when 3D is off, unavailable or failed. Without it nothing is drawn. */
  poster?: string;
  /** Skips the feature flag (design lab only). */
  force?: boolean;
  onEvent?: (m: JollyAiIncoming) => void;
  className?: string;
}

/** Jolly AI robot mascot: transparent, square, sized by its container. Shows a mood only. */
export const JollyAiScene = forwardRef<JollyAiHandle, JollyAiProps>(function JollyAiScene(
  { force = false, ...props },
  ref,
) {
  const { t } = useTranslation();
  if (force || isEnabled("spline_jolly_ai")) return <Live ref={ref} {...props} />;
  return props.poster ? (
    <Poster src={props.poster} alt={t("spline.jollyAi.ariaLabel")} className={props.className} />
  ) : null;
});

const box = "mx-auto aspect-square w-full max-w-[420px]";
function Poster({
  src,
  alt,
  className,
}: {
  src: string;
  alt: string;
  className?: string | undefined;
}) {
  return (
    <img src={src} alt={alt} loading="lazy" className={cn(box, "object-contain", className)} />
  );
}

const Live = forwardRef<JollyAiHandle, Omit<JollyAiProps, "force">>(function Live(
  { state = "idle", festive = true, poster, onEvent, className },
  ref,
) {
  const { t } = useTranslation();
  const onEventRef = useRef(onEvent);
  onEventRef.current = onEvent;
  const postRef = useRef<(m: JollyAiOutgoing) => void>(() => {});
  const f = useSplineFrame({
    baseUrl: JOLLY_AI_URL,
    origin: "self",
    isReady: (e, w) => parseJollyAiMessage(e, w)?.kind === "ready",
    onLoad: () => postRef.current(jollyAiHello()),
    onMessage: (e, w) => {
      const m = parseJollyAiMessage(e, w);
      if (m) onEventRef.current?.(m);
    },
  });
  const post = f.post as (m: JollyAiOutgoing) => void;
  postRef.current = post;
  const ready = f.phase === "ready" && f.mounted;
  /** No movement at Minimal effects or with reduced motion: the scene stays as a still robot. */
  const moving = ready && f.level !== "minimal" && !f.reduced;

  useEffect(() => {
    if (ready) post(jollyAiFestive(festive));
  }, [ready, festive, post]);
  useEffect(() => {
    if (!moving) return;
    post(jollyAiState(isJollyAiLoop(state) ? state : "idle"));
    if (!isJollyAiLoop(state)) post(jollyAiState(state));
  }, [moving, state, post]);

  useImperativeHandle(
    ref,
    () => ({
      play: (name) => {
        if (!moving) return false;
        post(jollyAiState(name));
        return true;
      },
      setLevel: (value) => {
        if (moving) post(jollyAiLevel(value));
      },
    }),
    [moving, post],
  );

  const label = t("spline.jollyAi.ariaLabel");
  if (f.phase === "fallback" || f.phase === "error")
    return poster ? <Poster src={poster} alt={label} className={className} /> : null;
  return (
    <div ref={f.boxRef} role="img" aria-label={label} className={cn("relative", box, className)}>
      {poster && f.phase !== "ready" && (
        <img
          src={poster}
          alt=""
          aria-hidden
          className="absolute inset-0 h-full w-full object-contain"
        />
      )}
      {f.mounted && f.src && (
        <iframe
          key={f.attempt}
          ref={f.frameRef}
          src={f.src}
          title={label}
          loading="lazy"
          tabIndex={-1}
          // The app is color-scheme: dark and the scene page is light; a mismatch makes browsers paint the frame white.
          style={{ colorScheme: "light" }}
          className={cn(
            "absolute inset-0 h-full w-full border-0 bg-transparent transition-opacity duration-500",
            f.phase === "ready" ? "opacity-100" : "opacity-0",
          )}
        />
      )}
    </div>
  );
});
