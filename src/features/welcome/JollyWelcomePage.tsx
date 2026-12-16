import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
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
  ChevronLeft,
  ChevronRight,
  Mic,
  MicOff,
  Pause,
  PartyPopper,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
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
import { markTourDone, markWelcomed } from "./welcome-gate";
import { useJollyVoice, type JollyVoiceStatus } from "./use-jolly-voice";
import { isEnabled } from "@/lib/flags";
import { narrationUrl, type NarrationLang } from "./tour-narration";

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

/** Time the helper gets to say "I'll take you there" before the page changes. */
const GUIDE_MS = 1600;
/** Guided tour: how long the intro and each feature stay on screen before moving on by themselves. */
const INTRO_MS = 6000;
const STEP_MS = 4500;
const LAST = WELCOME_FEATURES.length; // tour steps: -1 intro, 0..LAST-1 features, LAST closing words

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
  const [step, setStep] = useState(-1);
  const [playing, setPlaying] = useState(true);
  const touring = playing && !chosen && !hovered && !talking && step < LAST;
  // Spoken tour: "trying" until the first clip starts; phones may block sound until the user taps once.
  const lang: NarrationLang = i18n.language.startsWith("en") ? "en" : "es";
  const audio = useRef<HTMLAudioElement>(null);
  const [sound, setSound] = useState<Sound>("trying");
  const [askConsent, setAskConsent] = useState(false);
  const [clipDone, setClipDone] = useState(false);
  const voiced = sound === "on" || sound === "trying";
  const stepKey = step < 0 ? "intro" : step >= LAST ? "outro" : WELCOME_FEATURES[step]!.key;

  useEffect(() => {
    markWelcomed(user.id);
  }, [user.id]);
  // The tour walks through every feature by itself; it waits while the user hovers, talks or picks something.
  // With the voice on, each step waits for its clip to finish; without it, a fixed time per step.
  useEffect(() => {
    if (!touring || voiced) return;
    const id = window.setTimeout(() => setStep((s) => s + 1), step < 0 ? INTRO_MS : STEP_MS);
    return () => window.clearTimeout(id);
  }, [touring, voiced, step]);
  useEffect(() => {
    if (!touring || sound !== "on" || !clipDone) return;
    const id = window.setTimeout(() => setStep((s) => s + 1), 700);
    return () => window.clearTimeout(id);
  }, [touring, sound, clipDone]);
  // Plays the current step's clip; stops while the user talks with the helper or has picked a feature.
  useEffect(() => {
    const a = audio.current;
    if (!a) return;
    if (!voiced || chosen || talking) {
      a.pause();
      return;
    }
    const url = narrationUrl(lang, stepKey);
    if (!url) return;
    if (!a.src.endsWith(url)) {
      setClipDone(false);
      a.src = url;
    }
    startClip(a, setSound);
  }, [voiced, chosen, talking, lang, stepKey]);
  // Moves the robot's mouth while a clip plays.
  useEffect(() => {
    const a = audio.current;
    if (!a || sound !== "on") return;
    let raf = 0;
    const tick = () => {
      if (!a.paused) jolly.current?.setLevel(0.25 + 0.5 * Math.abs(Math.sin(a.currentTime * 9)));
      raf = window.requestAnimationFrame(tick);
    };
    raf = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(raf);
      jolly.current?.setLevel(0);
    };
  }, [sound]);
  const turnSoundOn = () => {
    const a = audio.current;
    if (!a) return;
    setSound("on");
    setClipDone(false);
    a.currentTime = 0;
    startClip(a, setSound); // inside the tap, so phones allow the sound
  };
  const turnSoundOff = () => {
    audio.current?.pause();
    setSound("off");
  };
  useEffect(() => {
    if (step >= LAST) markTourDone(user.id);
  }, [step, user.id]);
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

  const current = step >= 0 && step < LAST ? WELCOME_FEATURES[step] : null;
  const shown = hovered ?? current;
  const name = profile.data?.display_name?.trim();
  const mood: JollyAiState = chosen
    ? "helping"
    : voice.status === "speaking"
      ? "speaking"
      : voice.status === "listening"
        ? "listening"
        : voice.status === "connecting"
          ? "thinking"
          : shown || touring
            ? "speaking"
            : "idle";
  const voiceNote = VOICE_NOTES[voice.status];
  const bubble =
    voiceNote && !chosen
      ? t(`welcome.voice.${voiceNote}`)
      : chosen
        ? t("welcome.going", { feature: t(`welcome.features.${chosen.key}.title`) })
        : null;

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
          {bubble ??
            (shown ? (
              <>
                <strong className="block font-display text-base text-champagne">
                  {t(`welcome.features.${shown.key}.title`)}
                </strong>
                {t(`welcome.features.${shown.key}.body`)}
              </>
            ) : step >= LAST ? (
              t("welcome.outro")
            ) : (
              t("welcome.intro")
            ))}
        </p>
        {!chosen && (
          <div
            className="mx-auto mt-3 flex max-w-sm items-center justify-center gap-2"
            aria-label={t("welcome.tour.label")}
            role="group"
          >
            <TourButton
              label={t("welcome.tour.prev")}
              disabled={step < 0}
              onClick={() => {
                setPlaying(false);
                setStep((s) => Math.max(s - 1, -1));
              }}
            >
              <ChevronLeft aria-hidden className="size-4" />
            </TourButton>
            {step >= LAST ? (
              <TourButton
                label={t("welcome.tour.replay")}
                onClick={() => {
                  setStep(-1);
                  setPlaying(true);
                }}
              >
                <RotateCcw aria-hidden className="size-4" />
              </TourButton>
            ) : (
              <TourButton
                label={t(playing ? "welcome.tour.pause" : "welcome.tour.play")}
                onClick={() => {
                  if (playing) audio.current?.pause();
                  else if (sound === "on") startClip(audio.current, setSound);
                  setPlaying(!playing);
                }}
              >
                {playing ? (
                  <Pause aria-hidden className="size-4" />
                ) : (
                  <Play aria-hidden className="size-4" />
                )}
              </TourButton>
            )}
            <TourButton
              label={t("welcome.tour.next")}
              disabled={step >= LAST}
              onClick={() => {
                setPlaying(false);
                setStep((s) => Math.min(s + 1, LAST));
              }}
            >
              <ChevronRight aria-hidden className="size-4" />
            </TourButton>
            <span className="ml-1 min-w-12 text-xs tabular-nums text-ivory/70">
              {t("welcome.tour.step", {
                current: Math.min(Math.max(step + 1, 0), LAST),
                total: LAST,
              })}
            </span>
          </div>
        )}
        <audio
          ref={audio}
          preload="auto"
          onEnded={() => setClipDone(true)}
          onError={() => setSound((s) => (s === "off" ? s : "unavailable"))}
          className="hidden"
        />
        {!chosen && (sound === "blocked" || sound === "off") && (
          <p className="mt-3 text-center">
            <button
              type="button"
              onClick={turnSoundOn}
              className="btn-ruby inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-champagne focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            >
              <Volume2 aria-hidden className="size-4" /> {t("welcome.tour.listen")}
            </button>
          </p>
        )}
        {!chosen && sound === "on" && (
          <p className="mt-2 text-center">
            <button
              type="button"
              onClick={turnSoundOff}
              className="inline-flex items-center gap-1.5 text-xs text-ivory/70 underline-offset-4 hover:underline"
            >
              <VolumeX aria-hidden className="size-3.5" /> {t("welcome.tour.mute")}
            </button>
          </p>
        )}
        {current && !chosen && (
          <p className="mt-3 text-center">
            <button
              type="button"
              onClick={() => choose(current)}
              className="btn-gold inline-flex items-center gap-2 rounded-full px-5 py-2 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-champagne focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            >
              {t("welcome.tour.go", { feature: t(`welcome.features.${current.key}.title`) })}
            </button>
          </p>
        )}
        {isEnabled("jolly_voice") && !chosen && (
          <p className="mt-4 text-center">
            <button
              type="button"
              onClick={() => {
                if (talking) void voice.stop();
                else if (hasVoiceConsent()) void voice.start();
                else setAskConsent(true);
              }}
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
        {askConsent && !talking && !chosen && (
          <div
            role="group"
            aria-label={t("welcome.voice.consentLabel")}
            className="mx-auto mt-2 max-w-xs text-center text-[11px] leading-snug text-ivory/70"
          >
            <p>{t("welcome.voice.consent")}</p>
            <p className="mt-1.5 flex justify-center gap-4">
              <button
                type="button"
                onClick={() => {
                  saveVoiceConsent();
                  setAskConsent(false);
                  void voice.start(); // still inside the tap, so the microphone prompt can appear
                }}
                className="font-semibold text-champagne underline underline-offset-2"
              >
                {t("welcome.voice.consentAccept")}
              </button>
              <button
                type="button"
                onClick={() => setAskConsent(false)}
                className="underline underline-offset-2"
              >
                {t("welcome.voice.consentLater")}
              </button>
            </p>
          </div>
        )}
        <p className="mt-4 flex flex-wrap justify-center gap-x-4 gap-y-2 text-center">
          <Link to="/app" className="text-sm text-champagne underline-offset-4 hover:underline">
            {t("welcome.skip")}
          </Link>
          {step < LAST && (
            <Link
              to="/app"
              onClick={() => markTourDone(user.id)}
              className="text-sm text-ivory/70 underline-offset-4 hover:underline"
            >
              {t("welcome.tour.never")}
            </Link>
          )}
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
            const spotlight = !chosen && current?.key === f.key;
            return (
              <li key={f.key}>
                <button
                  type="button"
                  disabled={chosen !== null && !active}
                  aria-pressed={active}
                  aria-current={spotlight ? "step" : undefined}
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
                    (active || spotlight) &&
                      "ring-2 ring-champagne ring-offset-2 ring-offset-background",
                    spotlight && "scale-[1.03] transition-transform",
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

function TourButton({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className="inline-flex size-9 items-center justify-center rounded-full border border-champagne/40 text-champagne hover:bg-champagne/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-champagne disabled:opacity-40"
    >
      {children}
    </button>
  );
}

/**
 * Apple 5.1.2(i): the voice chat sends the user's voice and first name to ElevenLabs (third-party AI),
 * so the first time we ask for explicit permission, in small print, and remember the answer on this device.
 */
const CONSENT_KEY = "jg-voice-consent";
function hasVoiceConsent(): boolean {
  try {
    return localStorage.getItem(CONSENT_KEY) === "1";
  } catch {
    return false;
  }
}
function saveVoiceConsent() {
  try {
    localStorage.setItem(CONSENT_KEY, "1");
  } catch {
    /* storage blocked: we will simply ask again next time */
  }
}

type Sound = "trying" | "on" | "blocked" | "off" | "unavailable";

/** Starts (or resumes) a clip. A browser that refuses sound without a tap makes the tour offer a "listen" button. */
function startClip(a: HTMLAudioElement | null, setSound: (f: (s: Sound) => Sound) => void) {
  if (!a) return;
  let p: Promise<void> | undefined;
  try {
    p = a.play() as Promise<void> | undefined;
  } catch {
    p = undefined;
  }
  if (!p || typeof p.then !== "function") {
    setSound((s) => (s === "trying" ? "blocked" : s));
    return;
  }
  p.then(
    () => setSound((s) => (s === "trying" || s === "blocked" ? "on" : s)),
    (e: unknown) => {
      const blocked = e instanceof DOMException && e.name === "NotAllowedError";
      if (blocked) setSound((s) => (s === "off" ? s : "blocked"));
      // AbortError: a newer clip replaced this one; nothing to do.
    },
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
