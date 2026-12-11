import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { ComingSoonBadge } from "@/design-system/components/Badges";
import { useLocalizedMeta } from "@/app/language";

export function ComingSoonPage({ page, children }: { page: "login" | "signup" | "join" | "privacy" | "terms"; children?: ReactNode }) {
  const { t } = useTranslation();
  const title = t(`placeholder.${page}.title`);
  useLocalizedMeta(`${title} · JoyGather`, t(`placeholder.${page}.body`));
  return (
    <section className="glow-warm px-4 py-20 sm:py-28">
      <div className="mx-auto max-w-lg text-center">
        <ComingSoonBadge />
        <h1 className="mt-5 text-4xl text-ivory sm:text-5xl">{title}</h1>
        <p className="mt-4 text-muted-foreground">{t(`placeholder.${page}.body`)}</p>
        {children}
        <Button asChild variant="link" className="mt-8">
          <Link to="/">{t("nav.home")}</Link>
        </Button>
      </div>
    </section>
  );
}
