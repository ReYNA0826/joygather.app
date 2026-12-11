import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import {
  CalendarDays,
  CalendarHeart,
  Camera,
  Gift,
  Heart,
  Hourglass,
  Mail,
  Mic,
  MicOff,
  PartyPopper,
  TreePine,
  Trophy,
  Tv,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useEffects } from "@/design-system/effects/effects-provider";
import { JollyAiScene, type JollyAiHandle } from "@/design-system/3d/JollyAiScene";
import type { JollyAiIncoming, JollyAiState } from "@/design-system/3d/jolly-ai-protocol";
import { useAppUser } from "@/features/app/use-app-user";
import { markWelcomed } from "./welcome-gate";
import { useJollyVoice, type JollyVoiceStatus } from "./use-jolly-voice";
import { isEnabled } from "@/lib/flags";

/** Everything Jolly can take the user to. Keys match app.json → welcome.features. */
export const WELCOME_FEATURES = [
  { key: "celebration", tone: "quick-gold", to: "/app/celebrations/new", icon: PartyPopper },
  { key: "celebrations", tone: "quick-ruby", to: "/app/celebrations", icon: CalendarHeart },
  { key: "invitations", tone: "quick-ivory", to: "/app/invitations", icon: Mail },
  { key: "games", tone: "quick-night", to: "/app/games", icon: Trophy },
  { key: "santa", tone: "quick-ruby", to: "/app/secret-santa", icon: Gift },
  { key: "partyTv", tone: "quick-gold", to: "/app/party-tv", icon: Tv },
  { key: "cards", tone: "quick-ivory", to: "/app/cards", icon: Heart },
  { key: "memories", tone: "", to: "/app/memories", icon: Camera },
  { key: "wishes", tone: "quick-night", to: "/app/wishes", icon: TreePine },
  { key: "capsules", tone: "quick-ruby", to: "/app/capsules", icon: Hourglass },
  { key: "advent", tone: "quick-gold", to: "/app/advent", icon: CalendarDays },
] as const satisfies readonly { key: string; tone: string; to: string; icon: LucideIcon }[];
type Feature = (typeof WELCOME_FEATURES)[number];

/** Time Jolly gets to say "I'll take you there" before the page changes. */
const GUIDE_MS = 1600;

export function JollyWelcomePage() {
  const { t, i18n } = useTranslation("app");
  const { user, profile } = useAppUser();
  const { level } = useEffects();
  const navigate = useNavigate();
  const jolly = useRef<JollyAiHandle>(null);
  const [hovered, setHovered] = useState<Feature | null>(null);
  const [chosen, setChosen] = useState<Feature | null>(null);
  const timer = useRef<number | null>(null);
  const voice = useJollyVoice(i18n.language.startsWith("en") ? "en" : "es", (v) =>
    jolly.current?.setLevel(v),
  );
  const talking = LIVE.includes(voice.status);

  useEffect(() => {
    markWelcomed(user.id);
  }, [user.id]);
  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
    },
    [],
  );

  const onEvent = useCallback((m: JollyAiIncoming) => {
    if (m.kind === "ready") jolly.current?.play("greeting");
  }, []);

  const choose = (f: Feature) => {
    if (chosen) return;
    void voice.stop();
    setChosen(f);
    jolly.current?.play("excited");
    timer.current = window.setTimeout(
      () => void navigate({ to: f.to }),
      level === "minimal" ? 500 : GUIDE_MS,
    );
  };

  const name = profile.data?.display_name?.trim();
  const mood: JollyAiState = chosen
    ? "helping"
    : voice.status === "speaking"
      ? "speaking"
      : voice.status === "listening"
        ? "listening"
        : voice.status === "connecting"
          ? "thinking"
          : hovered
            ? "speaking"
            : "idle";
  const voiceNote = VOICE_NOTES[voice.status];
  const bubble =
    voiceNote && !chosen
      ? t(`welcome.voice.${voiceNote}`)
      : chosen
        ? t("welcome.going", { feature: t(`welcome.features.${chosen.key}.title`) })
        : hovered
          ? t(`welcome.features.${hovered.key}.body`)
          : t("welcome.intro");

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)] lg:items-start">
      <section className="lg:sticky lg:top-10" aria-labelledby="welcome-title">
        <JollyAiScene
          ref={jolly}
          state={mood}
          onEvent={onEvent}
          className="max-w-[260px] lg:max-w-[320px]"
        />
        <h1 id="welcome-title" className="mt-2 text-center font-display text-3xl text-ivory">
          {name ? t("welcome.hello", { name }) : t("welcome.helloAnon")}
        </h1>
        <p
          role="status"
          aria-live="polite"
          className="mx-auto mt-4 min-h-[5.5rem] max-w-sm rounded-2xl border border-champagne/40 bg-card/80 px-4 py-3 text-center text-sm leading-relaxed text-ivory/90"
        >
          {bubble}
        </p>
        {isEnabled("jolly_voice") && !chosen && (
          <p className="mt-4 text-center">
            <button
              type="button"
              onClick={() => void (talking ? voice.stop() : voice.start())}
              disabled={voice.status === "connecting"}
              aria-pressed={talking}
              className={cn(
                "inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold",
                talking ? "btn-ruby" : "btn-gold",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-champagne focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:opacity-60",
              )}
            >
              {talking ? (
                <MicOff aria-hidden className="size-4" />
              ) : (
                <Mic aria-hidden className="size-4" />
              )}
              {t(talking ? "welcome.voice.stop" : "welcome.voice.start")}
            </button>
          </p>
        )}
        <p className="mt-4 text-center">
          <Link to="/app" className="text-sm text-champagne underline-offset-4 hover:underline">
            {t("welcome.skip")}
          </Link>
        </p>
      </section>

      <section aria-labelledby="welcome-pick">
        <h2 id="welcome-pick" className="font-display text-xl text-ivory">
          {t("welcome.pick")}
        </h2>
        <ul className="mt-4 grid grid-cols-2 gap-3 xl:grid-cols-3">
          {WELCOME_FEATURES.map((f) => {
            const Icon = f.icon;
            const active = chosen?.key === f.key;
            return (
              <li key={f.key}>
                <button
                  type="button"
                  disabled={chosen !== null && !active}
                  aria-pressed={active}
                  onClick={() => choose(f)}
                  onMouseEnter={() => setHovered(f)}
                  onMouseLeave={() => setHovered(null)}
                  onFocus={() => setHovered(f)}
                  onBlur={() => setHovered(null)}
                  className={cn(
                    "quick-tile h-full w-full cursor-pointer",
                    f.tone,
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-champagne focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                    "disabled:cursor-default disabled:opacity-40",
                    active && "ring-2 ring-champagne ring-offset-2 ring-offset-background",
                  )}
                >
                  <Icon aria-hidden />
                  <strong>{t(`welcome.features.${f.key}.title`)}</strong>
                  <small>{t(`welcome.features.${f.key}.body`)}</small>
                </button>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}

const LIVE: JollyVoiceStatus[] = ["connecting", "listening", "speaking"];
/** Statuses that replace the speech bubble with a short note (keys under welcome.voice). */
const VOICE_NOTES: Partial<Record<JollyVoiceStatus, string>> = {
  connecting: "connecting",
  listening: "listening",
  ended: "ended",
  no_minutes: "noMinutes",
  not_configured: "notReady",
  mic_denied: "micDenied",
  error: "error",
};
