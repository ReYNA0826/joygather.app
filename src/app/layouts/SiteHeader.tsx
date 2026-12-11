import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { useAccount } from "@/features/auth/session";
import { EffectsSettings, LanguageSelector, SeasonSelector } from "./HeaderControls";

export function Wordmark() {
  return <span className="font-heading text-2xl font-semibold tracking-tight text-ivory">Joy<span className="text-gold-shine">Gather</span><span aria-hidden className="ml-1 align-top text-sm text-ruby">✦</span></span>;
}

export function SiteHeader({ guest = false }: { guest?: boolean }) {
  const { t } = useTranslation();
  const { user } = useAccount();
  return (
    <header className="sticky top-0 z-40 border-b border-gold/30 bg-background/85 backdrop-blur-md">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-50 focus:rounded-md focus:bg-champagne focus:px-3 focus:py-2 focus:text-emerald-deep">
        {t("nav.skip")}
      </a>
      <div className={`mx-auto flex ${guest ? "h-14" : "h-16"} max-w-6xl items-center justify-between gap-2 px-4 sm:px-6`}>
        <Link to="/" aria-label="JoyGather" className="min-w-0 shrink rounded-md">
          <Wordmark />
        </Link>
        <nav aria-label={t("nav.main")} className="flex shrink-0 items-center gap-1 sm:gap-2">
          {guest ? <LanguageSelector large /> : <><LanguageSelector className="hidden sm:flex" /><SeasonSelector /></>}
          <EffectsSettings large={guest} />
          {!guest && <Button asChild size="sm" variant="outline" className="ml-1 rounded-full bg-transparent">
            {user ? <Link to="/app">{t("shell.myArea", { ns: "app" })}</Link> : <Link to="/auth/login">{t("nav.login")}</Link>}
          </Button>}
        </nav>
      </div>
      {!guest && <div className="flex justify-end px-4 pb-2 sm:hidden">
        <LanguageSelector />
      </div>}
    </header>
  );
}
