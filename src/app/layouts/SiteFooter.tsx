import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { LanguageSelector } from "./HeaderControls";
import { Wordmark } from "./SiteHeader";

export function SiteFooter() {
  const { t } = useTranslation();
  return (
    <footer className="border-t border-border">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:grid-cols-[minmax(0,1fr)_auto] sm:px-6">
        <div className="min-w-0">
          <Wordmark />
          <p className="mt-3 font-heading text-lg italic text-muted-foreground">{t("slogan")}</p>
          <p className="mt-6 text-xs text-muted-foreground">{t("footer.rights", { year: 2026 })}</p>
        </div>
        <div className="flex flex-col gap-4 sm:items-end">
          <nav aria-label={t("footer.legal")} className="flex gap-5 text-sm">
            <Link to="/legal/privacy" className="rounded-sm underline-offset-4 hover:text-champagne hover:underline">{t("footer.privacy")}</Link>
            <Link to="/legal/terms" className="rounded-sm underline-offset-4 hover:text-champagne hover:underline">{t("footer.terms")}</Link>
          </nav>
          <LanguageSelector />
        </div>
      </div>
    </footer>
  );
}
