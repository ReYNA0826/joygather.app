import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useTheme } from "@/design-system/theme-provider";
import { Garland } from "./Festive";
import cover from "@/assets/christmas-cover.webp.asset.json";

export function SeasonHero({ title, subtitle, children, compact = false }: { title: string; subtitle: string; children?: ReactNode; compact?: boolean }) {
  const { theme } = useTheme();
  const { t } = useTranslation("app");
  return <header className={`season-hero ${compact ? "season-hero-compact" : ""}`}>
    {theme.id === "christmas" && <img src={cover.url} alt="" fetchPriority="high" className="season-cover" />}
    <Garland sprigs={false} />
    <div className="season-hero-copy">
      <p className="season-eyebrow">JoyGather <span aria-hidden> / </span>{t(theme.id === "christmas" ? "editorial.christmas" : "editorial.together")}</p>
      <h1 className="text-gold-shine pb-1 font-semibold">{title}</h1>
      <p className="season-subtitle">{subtitle}</p>
      {children && <div className="mt-6 flex flex-wrap gap-3">{children}</div>}
    </div>
  </header>;
}