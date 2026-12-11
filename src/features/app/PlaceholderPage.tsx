import { useTranslation } from "react-i18next";
import { CalendarHeart, Gift, Trophy } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { useLocalizedMeta } from "@/app/language";
import { EmptyState } from "./EmptyState";

export function PlaceholderPage({ section }: { section: "celebrations" | "games" }) {
  const { t } = useTranslation("app");
  const { t: ts } = useTranslation("santa");
  const { t: te } = useTranslation("elephant");
  const title = t(`pages.${section}.title`);
  useLocalizedMeta(`${title} · JoyGather`, t(`pages.${section}.body`));
  return (
    <div className="space-y-6">
      <h1 className="text-3xl text-ivory sm:text-4xl">{title}</h1>
      {section === "games" && (
        <EmptyState icon={Gift} soon={false} title={ts("entry.title")} body={ts("entry.body")} className="glow-warm border-champagne/40">
          <Button asChild className="mt-4"><Link to="/app/secret-santa">{ts("entry.open")}</Link></Button>
        </EmptyState>
      )}
      {section === "games" && (
        <EmptyState icon={Gift} soon={false} title={te("entry.title")} body={te("entry.body")} className="border-champagne/40">
          <Button asChild className="mt-4"><Link to="/app/white-elephant">{te("entry.open")}</Link></Button>
        </EmptyState>
      )}
      <EmptyState icon={section === "games" ? Trophy : CalendarHeart} title={t(`pages.${section}.emptyTitle`)} body={t(`pages.${section}.body`)} />
    </div>
  );
}
