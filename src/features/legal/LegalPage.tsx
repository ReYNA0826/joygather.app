import { Link, useHydrated } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { useLocalizedMeta } from "@/app/language";
import { LEGAL_DRAFT_REVIEW, LEGAL_LAST_UPDATED } from "./config";

type LegalSection = { id: string; title: string; paragraphs: string[] };

export function LegalPage({ page }: { page: "privacy" | "terms" }) {
  // Lazy routes may hydrate after LanguageSync has applied the saved language.
  const hydrated = useHydrated();
  const { t } = useTranslation("legal", hydrated ? {} : { lng: "es" });
  const sections = t(`${page}.sections`, { returnObjects: true }) as LegalSection[];
  useLocalizedMeta(`${t(`${page}.title`)} · JoyGather`, t(`${page}.description`));
  return (
    <article className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-16" aria-labelledby="legal-title">
      {LEGAL_DRAFT_REVIEW && (
        <aside className="mb-8 rounded-md border border-border bg-muted px-4 py-3 text-sm font-semibold text-foreground" aria-label={t("draft")}>
          {t("draft")}
        </aside>
      )}
      <header className="border-b border-border pb-8">
        <h1 id="legal-title" className="text-3xl text-foreground sm:text-4xl">{t(`${page}.title`)}</h1>
        <p className="mt-3 text-sm text-muted-foreground">{t("updated", { date: LEGAL_LAST_UPDATED })}</p>
        <p className="mt-6 break-words leading-7 text-muted-foreground">{t(`${page}.intro`)}</p>
      </header>
      <div className="space-y-9 py-9">
        {sections.map((section) => (
          <section key={section.id} aria-labelledby={`legal-${section.id}`}>
            <h2 id={`legal-${section.id}`} className="text-xl text-foreground sm:text-2xl">{section.title}</h2>
            <div className="mt-4 space-y-4 break-words leading-7 text-muted-foreground">
              {section.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
              {page === "privacy" && section.id === "analytics" && (
                <p><a href="https://lovable.dev/privacy" className="rounded-sm font-medium text-foreground underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-ring">{t("lovablePrivacyLink")}</a></p>
              )}
            </div>
          </section>
        ))}
      </div>
      <nav className="flex flex-wrap gap-x-6 gap-y-2 border-t border-border pt-6" aria-label={t("common:footer.legal")}>
        <Link to="/legal/privacy" className="inline-flex min-h-11 items-center rounded-sm text-sm underline underline-offset-4">{t("privacyLink")}</Link>
        <Link to="/legal/terms" className="inline-flex min-h-11 items-center rounded-sm text-sm underline underline-offset-4">{t("termsLink")}</Link>
      </nav>
    </article>
  );
}