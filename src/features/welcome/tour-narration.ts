import es from "@/locales/es/app.json";
import en from "@/locales/en/app.json";

/**
 * Spoken version of the JoyGather helper's guided tour. Each step is a fixed text from app.json
 * (intro, one per feature, closing words), turned into speech once by ElevenLabs on the server
 * and then served from the CDN cache. Only these fixed texts can be spoken, so the endpoint
 * cannot be used to make the voice say anything else.
 */
export const NARRATION_LANGS = ["es", "en"] as const;
export type NarrationLang = (typeof NARRATION_LANGS)[number];

const FEATURE_KEYS = Object.keys(es.welcome.features) as (keyof typeof es.welcome.features)[];
export const NARRATION_STEPS = ["intro", ...FEATURE_KEYS, "outro"] as const;

const LOCALES = { es, en } as const;
/** Same voice as the helper's live conversation agent. */
export const NARRATION_VOICE_ID = "0Dh7kNo8yRiNwU8UuOH0";

export function narrationText(lang: NarrationLang, step: string): string | null {
  const w = LOCALES[lang].welcome;
  if (step === "intro") return w.intro;
  if (step === "outro") return w.outro;
  const f = (w.features as Record<string, { title: string; body: string } | undefined>)[step];
  return f ? `${f.title}. ${f.body}` : null;
}

/** Short stable hash of the text, so the cached audio changes whenever the words change. */
function textHash(s: string): string {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
  return h.toString(36);
}

export function narrationUrl(lang: NarrationLang, step: string): string | null {
  const text = narrationText(lang, step);
  return text ? `/api/public/tour-voice/${lang}/${step}?v=${textHash(text)}` : null;
}
