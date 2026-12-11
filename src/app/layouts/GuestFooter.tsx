import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";

/** Compact footer for public guest game routes: legal links only (brand and language live in the header). */
export function GuestFooter() {
  const { t } = useTranslation();
  return (
    <footer className="border-t border-border">
      <nav aria-label={t("footer.legal")} className="mx-auto flex max-w-2xl items-center justify-center gap-2 px-4 py-2 text-xs text-muted-foreground">
        <Link to="/legal/privacy" className="inline-flex min-h-11 items-center rounded-sm px-2 underline-offset-4 hover:text-champagne hover:underline">{t("footer.privacy")}</Link>
        <span aria-hidden>·</span>
        <Link to="/legal/terms" className="inline-flex min-h-11 items-center rounded-sm px-2 underline-offset-4 hover:text-champagne hover:underline">{t("footer.terms")}</Link>
      </nav>
    </footer>
  );
}
