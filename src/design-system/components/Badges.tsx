import { useTranslation } from "react-i18next";
import { useHydrated } from "@tanstack/react-router";
import { cn } from "@/lib/utils";

export function DemoBadge({ className }: { className?: string }) {
  const hydrated = useHydrated();
  const { t } = useTranslation("common", hydrated ? {} : { lng: "es" });
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border border-champagne/50 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-champagne",
        className,
      )}
    >
      <span aria-hidden="true" className="size-1.5 rounded-full bg-champagne" />
      {t("badges.demo")}
    </span>
  );
}

export function ComingSoonBadge({ className }: { className?: string }) {
  const { t } = useTranslation();
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full bg-burgundy px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-ivory",
        className,
      )}
    >
      {t("badges.comingSoon")}
    </span>
  );
}
