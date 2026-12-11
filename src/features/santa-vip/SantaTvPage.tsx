import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Gift, Sparkles, Star, Tv } from "lucide-react";
import { programQuery, showQuery, signedVideoUrl } from "./api";
import type { Scene } from "./program";

// The big screen of the Santa VIP night. It follows the control room every second.
// Browsers only play sound after a tap, so the first screen asks for one tap ("Activar pantalla").
// Santa's videos are big (100–300 MB), so the TV computer plays them from its own disk:
// the host picks the folder once (files named <slot>.mp4, e.g. welcome.mp4, exc26-01.mp4).
// A video that was not picked falls back to the private copy in storage, if there is one.
// HeyGen burns a small label into the bottom edge of every frame, so the video is zoomed 8% from the top to keep it off the TV.

const localVideos = new Map<string, string>();

function slotOf(fileName: string) {
  return fileName.toLowerCase().replace(/\.(mp4|webm|mov)$/, "");
}

export const DEFAULT_EVENT = {
  name_es: "The North Pole Private Christmas Experience",
  subtitle_es: "Christmas Celebration 2026",
  team_es: "Elio Vázquez Immigration Law Team",
};

export function SantaTvPage({ ownerId }: { ownerId: string }) {
  const [armed, setArmed] = useState(false);
  const [loaded, setLoaded] = useState<string[]>([]);
  const show = useQuery(showQuery(ownerId, 1000));
  const program = useQuery(programQuery(ownerId));
  const event = program.data?.event ?? DEFAULT_EVENT;
  const scene = show.data?.scene ?? { kind: "idle" as const };

  if (!armed) {
    return (
      <Stage>
        <button
          type="button"
          onClick={() => {
            setArmed(true);
            void document.documentElement.requestFullscreen?.().catch(() => undefined);
          }}
          className="rounded-full bg-champagne px-10 py-5 font-display text-3xl text-emerald-deep shadow-[0_0_60px_rgba(233,202,137,0.45)] focus:outline-none focus-visible:ring-4 focus-visible:ring-ivory"
        >
          <Tv className="mr-3 inline size-8 align-[-0.15em]" aria-hidden /> Activar pantalla
        </button>
        <p className="mt-6 text-lg text-ivory/70">
          Toca una vez para permitir el sonido de los videos de Santa.
        </p>
        <label className="mt-10 cursor-pointer rounded-full border border-champagne/60 px-6 py-3 text-lg text-champagne hover:bg-champagne/10">
          Elegir los videos de Santa en esta computadora
          <input
            type="file"
            multiple
            accept="video/mp4,video/webm,video/quicktime"
            className="sr-only"
            onChange={(e) => {
              for (const file of Array.from(e.target.files ?? [])) {
                const slot = slotOf(file.name);
                const old = localVideos.get(slot);
                if (old) URL.revokeObjectURL(old);
                localVideos.set(slot, URL.createObjectURL(file));
              }
              setLoaded([...localVideos.keys()].sort());
            }}
          />
        </label>
        {program.data && (
          <ul className="mt-6 grid max-w-3xl grid-cols-2 gap-x-8 gap-y-1 text-left text-base">
            {program.data.videos.map((v) => (
              <li
                key={v.slot}
                className={loaded.includes(v.slot) ? "text-champagne" : "text-ivory/50"}
              >
                {loaded.includes(v.slot) ? "✓" : "·"} {v.label}{" "}
                <span className="text-ivory/40">({v.slot}.mp4)</span>
              </li>
            ))}
          </ul>
        )}
      </Stage>
    );
  }
  return <SceneView scene={scene} event={event} ownerId={ownerId} key={sceneKey(scene)} />;
}

function sceneKey(s: Scene) {
  return s.kind === "video"
    ? `video-${s.slot}-${s.nonce}`
    : s.kind === "gift"
      ? `gift-${s.number}`
      : s.kind === "title"
        ? `title-${s.title}`
        : s.kind;
}

function Stage({ children, dark }: { children: React.ReactNode; dark?: boolean }) {
  return (
    <main
      className={
        dark
          ? "fixed inset-0 z-[1000] bg-black"
          : "fixed inset-0 z-[1000] flex flex-col items-center justify-center overflow-hidden bg-[radial-gradient(ellipse_at_center,#174D3C_0%,#103B30_45%,#101B35_100%)] px-10 text-center text-ivory"
      }
    >
      {!dark && <Snow />}
      {!dark && <div className="relative z-10 flex flex-col items-center">{children}</div>}
    </main>
  );
}

function Snow() {
  const flakes = Array.from({ length: 40 }, (_, i) => i);
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0">
      {flakes.map((i) => (
        <span
          key={i}
          className="santa-snow absolute top-[-5%] block rounded-full bg-ivory/70"
          style={{
            left: `${(i * 37) % 100}%`,
            width: 3 + (i % 4),
            height: 3 + (i % 4),
            animationDelay: `${(i * 0.7) % 12}s`,
            animationDuration: `${10 + (i % 7)}s`,
            opacity: 0.25 + (i % 5) * 0.1,
          }}
        />
      ))}
      <style>{`@keyframes santaSnow{to{transform:translateY(110vh) translateX(30px)}} .santa-snow{animation:santaSnow linear infinite} @media (prefers-reduced-motion: reduce){.santa-snow{animation:none}}
      @keyframes santaRise{from{opacity:0;transform:translateY(24px) scale(.98)}to{opacity:1;transform:none}} .santa-rise{animation:santaRise 1.1s cubic-bezier(.2,.7,.2,1) both}`}</style>
    </div>
  );
}

function Gold({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <span
      className={`bg-[linear-gradient(180deg,#F6E3B4_0%,#E9CA89_45%,#B8924A_100%)] bg-clip-text text-transparent ${className}`}
    >
      {children}
    </span>
  );
}

export function SceneView({
  scene,
  event,
  ownerId,
}: {
  scene: Scene;
  event: typeof DEFAULT_EVENT;
  ownerId: string;
}) {
  if (scene.kind === "black") return <Stage dark>{null}</Stage>;
  if (scene.kind === "video")
    return <VideoScene ownerId={ownerId} slot={scene.slot} event={event} />;
  if (scene.kind === "gift") {
    return (
      <Stage>
        <p className="santa-rise flex items-center gap-3 text-2xl uppercase tracking-[0.35em] text-champagne">
          <Gift className="size-7" aria-hidden /> Bolsita número {scene.number}
        </p>
        <h1 className="santa-rise mt-8 max-w-5xl font-display text-7xl leading-tight [animation-delay:.6s] lg:text-8xl">
          <Gold>{scene.name}</Gold>
        </h1>
        {scene.description && (
          <p className="santa-rise mt-6 max-w-3xl text-3xl text-ivory/85 [animation-delay:1.2s]">
            {scene.description}
          </p>
        )}
        <Sparkles
          className="santa-rise mt-10 size-12 text-champagne [animation-delay:1.6s]"
          aria-hidden
        />
      </Stage>
    );
  }
  if (scene.kind === "title") {
    return (
      <Stage>
        {scene.eyebrow && (
          <p className="santa-rise text-2xl uppercase tracking-[0.35em] text-champagne">
            {scene.eyebrow}
          </p>
        )}
        <Star
          className="santa-rise mt-6 size-10 fill-champagne text-champagne [animation-delay:.3s]"
          aria-hidden
        />
        <h1 className="santa-rise mt-6 max-w-6xl font-display text-7xl leading-[1.05] [animation-delay:.5s] lg:text-8xl">
          <Gold>{scene.title}</Gold>
        </h1>
        {scene.subtitle && (
          <p className="santa-rise mt-8 max-w-4xl text-3xl text-ivory/85 [animation-delay:1s]">
            {scene.subtitle}
          </p>
        )}
      </Stage>
    );
  }
  return (
    <Stage>
      <p className="santa-rise text-2xl uppercase tracking-[0.35em] text-champagne">
        {event.team_es}
      </p>
      <h1 className="santa-rise mt-8 max-w-6xl font-display text-7xl leading-[1.05] [animation-delay:.4s] lg:text-8xl">
        <Gold>{event.name_es}</Gold>
      </h1>
      <p className="santa-rise mt-8 text-3xl text-ivory/85 [animation-delay:.9s]">
        {event.subtitle_es}
      </p>
    </Stage>
  );
}

function VideoScene({
  ownerId,
  slot,
  event,
}: {
  ownerId: string;
  slot: string;
  event: typeof DEFAULT_EVENT;
}) {
  const [url, setUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [ended, setEnded] = useState(false);
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    let alive = true;
    const local = localVideos.get(slot);
    if (local) {
      setUrl(local);
      return;
    }
    signedVideoUrl(ownerId, slot)
      .then((u) => {
        if (alive) setUrl(u);
      })
      .catch(() => {
        if (alive) setFailed(true);
      });
    return () => {
      alive = false;
    };
  }, [ownerId, slot]);
  useEffect(() => {
    const v = ref.current;
    if (!v || !url) return;
    v.play().catch(() => {
      v.muted = true;
      void v.play().catch(() => setFailed(true));
    });
  }, [url]);
  if (failed) return <SceneView scene={{ kind: "idle" }} event={event} ownerId={ownerId} />;
  return (
    <main className="fixed inset-0 z-[1000] bg-black">
      {url && (
        <video
          ref={ref}
          src={url}
          playsInline
          preload="auto"
          onEnded={() => setEnded(true)}
          onError={() => setFailed(true)}
          className={`h-full w-full origin-top scale-[1.08] object-cover transition-opacity duration-1000 ${ended ? "opacity-0" : "opacity-100"}`}
        />
      )}
      {ended && (
        <div className="absolute inset-0">
          <SceneView scene={{ kind: "idle" }} event={event} ownerId={ownerId} />
        </div>
      )}
    </main>
  );
}
