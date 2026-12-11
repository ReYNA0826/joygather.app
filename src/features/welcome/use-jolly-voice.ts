import { useCallback, useEffect, useRef, useState } from "react";
import { cancelJollyVoice, startJollyVoice } from "./jolly-voice.functions";

// Loaded only when the user taps "talk to Jolly" (keeps the app bundle small), pinned like the Spline runtime.
const SDK_URL = "https://cdn.jsdelivr.net/npm/@elevenlabs/client@1.41.0/+esm";

export type JollyVoiceStatus =
  | "idle"
  | "connecting"
  | "listening"
  | "speaking"
  | "ended"
  | "no_minutes"
  | "not_configured"
  | "mic_denied"
  | "error";

interface Session {
  endSession(): Promise<void>;
  getOutputVolume(): number;
}
interface Sdk {
  Conversation: { startSession(options: Record<string, unknown>): Promise<Session> };
}

const CONNECT_TIMEOUT_MS = 20_000;

let sdkPromise: Promise<Sdk> | null = null;
const loadSdk = () => (sdkPromise ??= import(/* @vite-ignore */ SDK_URL) as Promise<Sdk>);

/**
 * Voice conversation with Jolly. The server hands out a one-time signed URL after taking
 * today's allowance; this hook only plays it. onLevel receives the voice loudness (0–1)
 * so the 3D Jolly can move its mouth while speaking.
 */
export function useJollyVoice(language: "es" | "en", onLevel?: (value: number) => void) {
  const [status, setStatus] = useState<JollyVoiceStatus>("idle");
  const session = useRef<Session | null>(null);
  const frame = useRef<number | null>(null);
  const alive = useRef(true);
  const levelCb = useRef(onLevel);
  levelCb.current = onLevel;

  const stopMeter = () => {
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    frame.current = null;
  };
  // Reads the agent's loudness every frame while it speaks (refs only, so it never goes stale).
  const meter = useRef<() => void>(() => undefined);
  meter.current = () => {
    const s = session.current;
    if (!s) return;
    levelCb.current?.(Math.min(1, s.getOutputVolume() * 2.5));
    frame.current = requestAnimationFrame(() => meter.current());
  };

  const stop = useCallback(async () => {
    stopMeter();
    const s = session.current;
    session.current = null;
    if (s) await s.endSession().catch(() => undefined);
  }, []);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      void stop();
    };
  }, [stop]);

  const start = useCallback(async () => {
    if (session.current) return;
    setStatus("connecting");
    // Ask for the microphone first, so a "no" costs nothing from today's allowance.
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((track) => track.stop());
    } catch {
      if (alive.current) setStatus("mic_denied");
      return;
    }
    const res = await startJollyVoice().catch(() => null);
    if (!alive.current) return;
    if (!res) return setStatus("error");
    if (!res.ok)
      return setStatus(
        res.error === "no_minutes"
          ? "no_minutes"
          : res.error === "not_configured"
            ? "not_configured"
            : "error",
      );
    // Give the allowance back if Jolly never got to speak (connection failed or stayed silent).
    let spoke = false;
    let refunded = false;
    const giveBack = (stage: "connect" | "silent") => {
      if (spoke || refunded) return;
      refunded = true;
      void cancelJollyVoice({ data: { sessionId: res.sessionId, stage } }).catch(() => undefined);
    };
    try {
      const { Conversation } = await loadSdk();
      const pending = Conversation.startSession({
        signedUrl: res.signedUrl,
        connectionType: "websocket",
        dynamicVariables: {
          user_first_name: res.firstName || (language === "es" ? "amigo" : "friend"),
          language,
        },
        overrides: { agent: { language } },
        onModeChange: ({ mode }: { mode: string }) => {
          if (!alive.current) return;
          if (mode === "speaking") {
            spoke = true;
            setStatus("speaking");
            if (frame.current === null)
              frame.current = requestAnimationFrame(() => meter.current());
          } else {
            setStatus("listening");
            stopMeter();
            levelCb.current?.(0);
          }
        },
        onDisconnect: () => {
          giveBack("silent");
          stopMeter();
          session.current = null;
          if (alive.current) setStatus("ended");
        },
        onError: () => {
          giveBack("silent");
          if (alive.current) setStatus("error");
        },
      });
      // Never leave the user waiting on a connection that will not come: after 20 s, give up.
      let timer: ReturnType<typeof setTimeout> | undefined;
      const timeout = new Promise<null>((resolve) => { timer = setTimeout(() => resolve(null), CONNECT_TIMEOUT_MS); });
      const s = await Promise.race([pending, timeout]);
      clearTimeout(timer);
      if (!s) {
        void pending.then((late) => late.endSession()).catch(() => undefined);
        throw new Error("connect_timeout");
      }
      if (!alive.current) return void s.endSession();
      session.current = s;
      setStatus((prev) => (prev === "connecting" ? "listening" : prev));
    } catch {
      giveBack("connect");
      if (alive.current) setStatus("error");
    }
  }, [language]);

  return { status, start, stop };
}
