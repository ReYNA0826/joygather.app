import { useCallback, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { detectLanguage, isLanguage, LANGUAGE_STORAGE_KEY, type Language } from "@/lib/i18n";

/** Applies the saved or browser language after hydration and keeps <html lang> in sync. */
export function LanguageSync() {
  const { i18n } = useTranslation();

  useEffect(() => {
    // ?lang= lets a link (e.g. the host's big-screen link) open in the sender's language without saving it.
    const requested = new URLSearchParams(window.location.search).get("lang");
    const lang = detectLanguage(isLanguage(requested) ? requested : window.localStorage.getItem(LANGUAGE_STORAGE_KEY), navigator.languages ?? [navigator.language]);
    if (lang !== i18n.language) void i18n.changeLanguage(lang);
  }, [i18n]);

  useEffect(() => {
    const apply = (lng: string) => {
      document.documentElement.lang = lng;
    };
    apply(i18n.language);
    i18n.on("languageChanged", apply);
    return () => i18n.off("languageChanged", apply);
  }, [i18n]);

  return null;
}

export function useLanguage() {
  const { i18n } = useTranslation();
  const lang: Language = isLanguage(i18n.language) ? i18n.language : "es";
  const setLanguage = useCallback((next: Language) => {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, next);
    void i18n.changeLanguage(next);
  }, [i18n]);
  return { lang, setLanguage };
}

/** Updates the tab title and description in the visitor's language (server renders Spanish). */
export function useLocalizedMeta(title: string, description: string) {
  useEffect(() => {
    document.title = title;
    document.querySelector('meta[name="description"]')?.setAttribute("content", description);
  }, [title, description]);
}
