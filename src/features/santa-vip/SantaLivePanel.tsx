import { useEffect, useRef, useState } from "react";
import { Loader2, Mic, MicOff, PhoneOff, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { startSantaLive, stopSantaLive } from "./live.functions";

// Santa en vivo right inside Santa VIP (web only): the host can see and talk to the live
// LiveAvatar Santa (ElevenLabs agent) from this browser, without the TV.
// Same server functions as the TV: the LiveAvatar key never reaches the browser.

const LIVE_SDK_URL = "https://cdn.jsdelivr.net/npm/@heygen/liveavatar-web-sdk@0.0.23/+esm";
type LiveSession = {
  start(): Promise<void>;
  stop(): Promise<void>;
  attach(el: HTMLMediaElement): void;
  on(event: string, cb: (...args: unknown[]) => void): void;
  voiceChat: { mute(): Promise<void>; unmute(): Promise<void> };
};
type LiveSdk = {
  LiveAvatarSession: new (token: string, opts: Record<string, unknown>) => LiveSession;
};
let liveSdk: Promise<LiveSdk> | null = null;

const ERRORS: Record<string, string> = {
  not_configured: "Falta la clave de LiveAvatar en el servidor (LIVEAVATAR_API_KEY en Vercel).",
  avatar_not_ready: "El avatar de Santa no está listo en LiveAvatar.",
  forbidden: "Esta cuenta no puede iniciar a Santa en vivo.",
  unavailable: "Santa no pudo conectarse. Prueba otra vez en un momento.",
};

type Status = "idle" | "connecting" | "live" | "error";

export function SantaLivePanel() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const sessionRef = useRef<LiveSession | null>(null);
  const sessionIdRef = useRef<string | null>(null);
  const [status, setStatus] = useState<Status>("idle");
  const [message, setMessage] = useState<string | null>(null);
  const [muted, setMuted] = useState(false);

  const cleanup = () => {
    const s = sessionRef.current;
    const id = sessionIdRef.current;
    sessionRef.current = null;
    sessionIdRef.current = null;
    if (s) void s.stop().catch(() => undefined);
    else if (id) void stopSantaLive({ data: { sessionId: id } }).catch(() => undefined);
  };

  useEffect(() => cleanup, []);

  const start = async () => {
    if (status === "connecting" || status === "live") return;
    setStatus("connecting");
    setMessage(null);
    setMuted(false);
    const res = await startSantaLive().catch(() => null);
    if (!res || !res.ok) {
      setMessage(ERRORS[res && !res.ok ? res.error : "unavailable"] ?? ERRORS["unavailable"]!);
      setStatus("error");
      return;
    }
    sessionIdRef.current = res.sessionId;
    try {
      const { LiveAvatarSession } = await (liveSdk ??= import(
        /* @vite-ignore */ LIVE_SDK_URL
      ) as Promise<LiveSdk>);
      const session = new LiveAvatarSession(res.token, { voiceChat: {}, autoKeepAlive: true });
      sessionRef.current = session;
      session.on("session.stream_ready", () => {
        if (videoRef.current) session.attach(videoRef.current);
        setStatus("live");
      });
      session.on("session.disconnected", () => {
        if (sessionRef.current !== session) return;
        sessionRef.current = null;
        sessionIdRef.current = null;
        setMessage("La conversación con Santa terminó.");
        setStatus("idle");
      });
      await session.start();
    } catch {
      cleanup();
      setMessage(ERRORS["unavailable"]!);
      setStatus("error");
    }
  };

  // Pause Santa's hearing while the room is noisy; he keeps showing and can finish talking.
  const toggleMute = () => {
    const s = sessionRef.current;
    if (!s) return;
    const next = !muted;
    setMuted(next);
    void (next ? s.voiceChat.mute() : s.voiceChat.unmute()).catch(() => setMuted(!next));
  };

  const stop = () => {
    cleanup();
    setStatus("idle");
    setMessage("Santa fue a darle de comer a los renos.");
  };

  return (
    <section className="space-y-4">
      <div className="relative aspect-video w-full overflow-hidden rounded-3xl border-2 border-champagne/60 bg-black shadow-[0_30px_80px_rgba(0,0,0,0.5)]">
        <video ref={videoRef} autoPlay playsInline className="h-full w-full object-cover" />
        {status !== "live" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-[radial-gradient(ellipse_at_center,#174D3C_0%,#103B30_55%,#101B35_100%)] px-6 text-center">
            {status === "connecting" ? (
              <>
                <Loader2 className="size-12 animate-spin text-champagne" aria-hidden />
                <p className="mt-4 font-display text-2xl text-ivory">
                  Conectando con el Polo Norte…
                </p>
                <p className="mt-2 text-sm text-ivory/60">
                  Si el navegador pregunta por el micrófono, toca «Permitir».
                </p>
              </>
            ) : (
              <>
                <Sparkles className="size-12 text-champagne" aria-hidden />
                <p className="mt-4 font-display text-2xl text-ivory">Santa está en el Polo Norte</p>
                <p className="mt-2 max-w-md text-sm text-ivory/60">
                  Toca «Hablar con Santa» para verlo en vivo y conversar con él desde esta
                  computadora o este teléfono.
                </p>
              </>
            )}
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        {status === "live" && (
          <Button
            size="lg"
            variant={muted ? "default" : "outline"}
            aria-pressed={muted}
            onClick={toggleMute}
          >
            {muted ? (
              <>
                <Mic aria-hidden /> Activar micrófono
              </>
            ) : (
              <>
                <MicOff aria-hidden /> Silenciar micrófono
              </>
            )}
          </Button>
        )}
        {status === "live" || status === "connecting" ? (
          <Button size="lg" variant="outline" onClick={stop}>
            <PhoneOff aria-hidden /> Despedir a Santa
          </Button>
        ) : (
          <Button size="lg" className="btn-gold" onClick={() => void start()}>
            <Mic aria-hidden /> Hablar con Santa
          </Button>
        )}
      </div>
      {message && (
        <p
          role={status === "error" ? "alert" : "status"}
          className={status === "error" ? "text-destructive" : "text-ivory/80"}
        >
          {message}
        </p>
      )}
    </section>
  );
}
