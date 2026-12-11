import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import esCommon from "@/locales/es/common.json";
import esLanding from "@/locales/es/landing.json";
import esDesign from "@/locales/es/design.json";
import enCommon from "@/locales/en/common.json";
import enLanding from "@/locales/en/landing.json";
import enDesign from "@/locales/en/design.json";
import esApp from "@/locales/es/app.json";
import enApp from "@/locales/en/app.json";
import esCelebrations from "@/locales/es/celebrations.json";
import enCelebrations from "@/locales/en/celebrations.json";
import esStudio from "@/locales/es/studio.json";
import enStudio from "@/locales/en/studio.json";
import esSanta from "@/locales/es/santa.json";
import enSanta from "@/locales/en/santa.json";
import esElephant from "@/locales/es/elephant.json";
import enElephant from "@/locales/en/elephant.json";
import esParty from "@/locales/es/party.json";
import enParty from "@/locales/en/party.json";
import esBingo from "@/locales/es/bingo.json";
import enBingo from "@/locales/en/bingo.json";
import esTrivia from "@/locales/es/trivia.json";
import enTrivia from "@/locales/en/trivia.json";
import esCards from "@/locales/es/cards.json";
import enCards from "@/locales/en/cards.json";
import esMyInv from "@/locales/es/myInvitations.json";
import enMyInv from "@/locales/en/myInvitations.json";
import esGames from "@/locales/es/games.json";
import enGames from "@/locales/en/games.json";
import esAdmin from "@/locales/es/admin.json";
import enAdmin from "@/locales/en/admin.json";
import esBilling from "@/locales/es/billing.json";
import enBilling from "@/locales/en/billing.json";
import esMemories from "@/locales/es/memories.json";
import enMemories from "@/locales/en/memories.json";
import esNotifications from "@/locales/es/notifications.json";
import enNotifications from "@/locales/en/notifications.json";
import esTraditions from "@/locales/es/traditions.json";
import enTraditions from "@/locales/en/traditions.json";
import esItinerary from "@/locales/es/itinerary.json";
import enItinerary from "@/locales/en/itinerary.json";
import esLegal from "@/locales/es/legal.json";
import enLegal from "@/locales/en/legal.json";

export const SUPPORTED_LANGUAGES = ["es", "en"] as const;
export type Language = (typeof SUPPORTED_LANGUAGES)[number];
export const DEFAULT_LANGUAGE: Language = "es";
export const LANGUAGE_STORAGE_KEY = "jg-lang";

export function isLanguage(value: unknown): value is Language {
  return value === "es" || value === "en";
}

/** Saved choice first, then the browser's preferred languages, then Spanish. */
export function detectLanguage(stored: string | null, browserLanguages: readonly string[]): Language {
  if (isLanguage(stored)) return stored;
  for (const lang of browserLanguages) {
    const base = lang.toLowerCase().split("-")[0];
    if (isLanguage(base)) return base;
  }
  return DEFAULT_LANGUAGE;
}

if (!i18n.isInitialized) {
  void i18n.use(initReactI18next).init({
    resources: {
      es: { common: esCommon, landing: esLanding, design: esDesign, app: esApp, celebrations: esCelebrations, studio: esStudio, santa: esSanta, elephant: esElephant, cards: esCards, myInvitations: esMyInv, games: esGames, admin: esAdmin, memories: esMemories, notifications: esNotifications, trivia: esTrivia, bingo: esBingo, party: esParty, traditions: esTraditions, billing: esBilling, itinerary: esItinerary, legal: esLegal },
      en: { common: enCommon, landing: enLanding, design: enDesign, app: enApp, celebrations: enCelebrations, studio: enStudio, santa: enSanta, elephant: enElephant, cards: enCards, myInvitations: enMyInv, games: enGames, admin: enAdmin, memories: enMemories, notifications: enNotifications, trivia: enTrivia, bingo: enBingo, party: enParty, traditions: enTraditions, billing: enBilling, itinerary: enItinerary, legal: enLegal },
    },
    lng: DEFAULT_LANGUAGE,
    fallbackLng: DEFAULT_LANGUAGE,
    ns: ["common", "landing", "design", "app", "celebrations", "studio", "santa", "elephant", "cards", "myInvitations", "games", "admin", "memories", "notifications", "trivia", "bingo", "party", "traditions", "billing", "itinerary", "legal"],
    defaultNS: "common",
    interpolation: { escapeValue: false },
    initAsync: false,
    react: { useSuspense: false },
  });
}

i18n.addResourceBundle("es", "cards", esCards, true, true);
i18n.addResourceBundle("en", "cards", enCards, true, true);
i18n.addResourceBundle("es", "myInvitations", esMyInv, true, true);
i18n.addResourceBundle("en", "myInvitations", enMyInv, true, true);
i18n.addResourceBundle("es", "games", esGames, true, true);
i18n.addResourceBundle("en", "games", enGames, true, true);

i18n.addResourceBundle("es", "traditions", esTraditions, true, true);
i18n.addResourceBundle("en", "traditions", enTraditions, true, true);

// Register updated content even when the shared instance was initialized before a preview reload.
i18n.addResourceBundle("es", "landing", esLanding, true, true);
i18n.addResourceBundle("en", "landing", enLanding, true, true);
i18n.addResourceBundle("es", "legal", esLegal, true, true);
i18n.addResourceBundle("en", "legal", enLegal, true, true);

export default i18n;
