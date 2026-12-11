import { useTranslation } from "react-i18next";

/** Contextual help shared by the two existing host lists, with no new navigation. */
export function JoinGuide() {
  const { t } = useTranslation("santa");
  return <details className="border-y border-border py-3 text-sm">
    <summary className="min-h-11 cursor-pointer content-center font-semibold text-foreground">{t("guide.title")}</summary>
    <div className="space-y-3 pb-3 pt-2 text-muted-foreground">
      <p>{t("guide.santa")}</p>
      <p>{t("guide.elephant")}</p>
      <p className="break-words">{t("guide.public")}</p>
    </div>
  </details>;
}
