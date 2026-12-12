import { useTranslation } from "react-i18next";
import { ArrowRight, Send, UserRound, UsersRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { Celebration } from "./api";
import { GroupLinkPanel } from "./GroupLinkPanel";

/** The visible way to share a celebration: one group link, or personal links per guest. */
export function InviteShareDialog({ celebration, open, onOpenChange, onPersonal }: {
  celebration: Celebration; open: boolean; onOpenChange: (open: boolean) => void; onPersonal: () => void;
}) {
  const { t } = useTranslation("celebrations");
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto border-border bg-forest">
        <DialogHeader>
          <DialogTitle className="text-ivory">{t("shareDialog.title")}</DialogTitle>
          <DialogDescription>{t("shareDialog.body")}</DialogDescription>
        </DialogHeader>
        <section aria-labelledby="share-group-h" className="space-y-3 rounded-2xl border border-champagne/40 bg-champagne/5 p-4">
          <h3 id="share-group-h" className="flex items-center gap-2 text-base font-semibold text-ivory"><UsersRound className="size-4 text-champagne" aria-hidden /> {t("shareDialog.groupTitle")}</h3>
          <GroupLinkPanel celebrationId={celebration.id} title={celebration.title} />
        </section>
        <section aria-labelledby="share-personal-h" className="space-y-2 rounded-2xl border border-border bg-card/50 p-4">
          <h3 id="share-personal-h" className="flex items-center gap-2 text-base font-semibold text-ivory"><UserRound className="size-4 text-champagne" aria-hidden /> {t("shareDialog.personalTitle")}</h3>
          <p className="text-sm text-muted-foreground">{t("shareDialog.personalBody")}</p>
          <Button variant="outline" onClick={() => { onOpenChange(false); onPersonal(); }}>{t("shareDialog.personalCta")} <ArrowRight aria-hidden /></Button>
        </section>
      </DialogContent>
    </Dialog>
  );
}

export function InviteShareButton({ onClick, className }: { onClick: () => void; className?: string }) {
  const { t } = useTranslation("celebrations");
  return <Button size="lg" onClick={onClick} className={className}><Send aria-hidden /> {t("shareDialog.button")}</Button>;
}
