import { useCallback, useEffect, useRef, useState } from "react";
import { useEffects } from "@/design-system/effects/effects-provider";
import { SPLINE_ORIGIN, hasWebGL, isFromSceneFrame, postToSceneFrames } from "./spline-protocol";

export const READY_TIMEOUT_MS = 15_000;
export type FramePhase = "probing" | "loading" | "ready" | "error" | "fallback";
export interface RawSceneMessage { at: number; origin: string; fromOurFrame: boolean; data: unknown }

/**
 * Shared iframe lifecycle for Spline scenes: WebGL probe, display-only URL params,
 * offscreen unmount, 15 s ready timeout, Retry. Each scene supplies its own message parser.
 */
export function useSplineFrame(opts: {
  baseUrl: string;
  /** Origin allowed to talk to us. Defaults to Spline; self-hosted scenes pass "self" (this site's origin). */
  origin?: "spline" | "self";
  /** Return true when a message counts as "ready". Called only for exact-origin messages from our iframe. */
  isReady: (e: MessageEvent, frame: Window) => boolean;
  onMessage?: (e: MessageEvent, frame: Window) => void;
  onRaw?: (m: RawSceneMessage) => void;
  /** Treat iframe load as ready (scene has no ready event). */
  readyOnLoad?: boolean;
  onLoad?: () => void;
}) {
  const { level, ready: effectsReady } = useEffects();
  const frameRef = useRef<HTMLIFrameElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const o = useRef(opts);
  o.current = opts;
  const [phase, setPhase] = useState<FramePhase>("probing");
  const [visible, setVisible] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [src, setSrc] = useState<string | null>(null);
  const [reduced, setReduced] = useState(false);

  useEffect(() => setPhase(hasWebGL() ? "loading" : "fallback"), []);
  useEffect(() => {
    if (!effectsReady) return;
    const rm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setReduced(rm);
    const u = new URL(opts.baseUrl, window.location.origin);
    u.searchParams.set("parentOrigin", window.location.origin);
    if (level === "minimal" || rm) u.searchParams.set("rm", "1");
    if (level !== "full") u.searchParams.set("quality", "low");
    setSrc(u.toString());
  }, [effectsReady, level, opts.baseUrl]);
  useEffect(() => {
    const el = boxRef.current;
    if (!el || typeof IntersectionObserver === "undefined") { setVisible(true); return; }
    const io = new IntersectionObserver(([en]) => setVisible(Boolean(en?.isIntersecting)), { rootMargin: "100px" });
    io.observe(el);
    return () => io.disconnect();
  }, [phase]);

  const mounted = (phase === "loading" || phase === "ready") && visible && src !== null;

  useEffect(() => {
    if (!mounted) return;
    setPhase("loading");
    const timer = window.setTimeout(() => setPhase("error"), READY_TIMEOUT_MS);
    const onMsg = (e: MessageEvent) => {
      const win = frameRef.current?.contentWindow ?? null;
      const allowed = o.current.origin === "self" ? window.location.origin : SPLINE_ORIGIN;
      const fromOurFrame = win !== null && isFromSceneFrame(e.source, win);
      if (fromOurFrame || e.origin === allowed) o.current.onRaw?.({ at: Date.now(), origin: e.origin, fromOurFrame, data: e.data });
      if (!win || !fromOurFrame || e.origin !== allowed) return;
      if (o.current.isReady(e, win)) { window.clearTimeout(timer); setPhase("ready"); }
      o.current.onMessage?.(e, win);
    };
    window.addEventListener("message", onMsg);
    const frame = frameRef.current;
    const onLoad = () => {
      o.current.onLoad?.();
      if (o.current.readyOnLoad) { window.clearTimeout(timer); setPhase("ready"); }
    };
    frame?.addEventListener("load", onLoad);
    return () => { window.clearTimeout(timer); window.removeEventListener("message", onMsg); frame?.removeEventListener("load", onLoad); };
  }, [mounted, attempt]);

  const post = useCallback((msg: unknown) => {
    const win = frameRef.current?.contentWindow;
    if (o.current.origin === "self") win?.postMessage(msg, window.location.origin);
    else postToSceneFrames(win, msg);
  }, []);
  const retry = useCallback(() => { setAttempt((a) => a + 1); setPhase("loading"); }, []);

  return { frameRef, boxRef, phase, mounted, src, attempt, post, retry, level, reduced };
}
