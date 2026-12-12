import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Link2, Loader2, Power, RefreshCw, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SharePanel } from "@/features/sharing/SharePanel";
import { groupLinkQuery, groupLinkUrl, useCreateGroupLink, useUpdateGroupLink, type GroupLink } from "./group-link";
import { Confirm } from "./Confirm";

/** Host controls for the celebration's single group link: create, share, limits, turn off, replace. */
export function GroupLinkPanel({ celebrationId, title }: { celebrationId: string; title: string }) {
  const { t } = useTranslation("celebrations");
  const q = useQuery(groupLinkQuery(celebrationId));
  const create = useCreateGroupLink(celebrationId);

  if (q.isPending) return <p role="status" className="text-sm text-muted-foreground">{t("common.loading")}</p>;
  if (q.isError) return <p role="alert" className="text-sm text-[hsl(0_85%_75%)]">{t("groupLink.loadError")}</p>;
  const link = q.data;
  if (!link)
    return (
      <div className="space-y-3">
        <p className="text-sm text-muted-foreground">{t("groupLink.intro")}</p>
        {create.isError && <p role="alert" className="text-sm text-[hsl(0_85%_75%)]">{t("errors.save")}</p>}
        <Button onClick={() => create.mutate()} disabled={create.isPending} className="min-h-11">
          {create.isPending ? <Loader2 className="animate-spin" aria-hidden /> : <Link2 aria-hidden />} {t("groupLink.create")}
        </Button>
      </div>
    );
  return <ActiveLink celebrationId={celebrationId} title={title} link={link} />;
}

function ActiveLink({ celebrationId, title, link }: { celebrationId: string; title: string; link: GroupLink }) {
  const { t } = useTranslation("celebrations");
  const create = useCreateGroupLink(celebrationId);
  const update = useUpdateGroupLink(celebrationId);
  const url = groupLinkUrl(link.token);
  const [plusOnes, setPlusOnes] = useState(String(link.max_plus_ones));
  const [cap, setCap] = useState(link.max_guests ? String(link.max_guests) : "");
  const [saved, setSaved] = useState(false);
  useEffect(() => { setPlusOnes(String(link.max_plus_ones)); setCap(link.max_guests ? String(link.max_guests) : ""); }, [link.max_plus_ones, link.max_guests]);

  const plusOk = /^\d{1,2}$/.test(plusOnes) && Number(plusOnes) <= 20;
  const capOk = cap.trim() === "" || (/^\d{1,4}$/.test(cap.trim()) && Number(cap) <= 1000);
  const saveLimits = () => {
    if (!plusOk || !capOk) return;
    setSaved(false);
    update.mutate({ active: link.active, maxPlusOnes: Number(plusOnes), maxGuests: cap.trim() === "" ? 0 : Number(cap) }, { onSuccess: () => setSaved(true) });
  };
  const toggle = () => update.mutate({ active: !link.active, maxPlusOnes: link.max_plus_ones, maxGuests: link.max_guests ?? 0 });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${link.active ? "border-champagne/60 bg-champagne/15 text-champagne" : "border-border bg-background/40 text-muted-foreground"}`}>
          {link.active ? t("groupLink.on") : t("groupLink.off")}
        </span>
        <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
          <Users className="size-3.5" aria-hidden />
          {link.max_guests ? t("groupLink.usedOf", { count: link.used, max: link.max_guests }) : t("groupLink.used", { count: link.used })}
        </span>
      </div>

      {link.active ? (
        <>
          <Input readOnly value={url} aria-label={t("groupLink.label")} onFocus={(e) => e.currentTarget.select()} />
          <SharePanel url={url} qr qrFileName="joygather-link-de-grupo.png"
            subject={t("share.subject", { title })} message={t("groupLink.shareMessage", { title })} />
          <p className="text-xs text-muted-foreground">{t("groupLink.privacy")}</p>
        </>
      ) : (
        <p className="text-sm text-muted-foreground">{t("groupLink.offBody")}</p>
      )}

      <div className="grid gap-3 rounded-2xl border border-border bg-background/40 p-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor={`gl-plus-${celebrationId}`}>{t("groupLink.maxPlusOnes")}</Label>
          <Input id={`gl-plus-${celebrationId}`} inputMode="numeric" value={plusOnes} onChange={(e) => { setPlusOnes(e.target.value); setSaved(false); }} aria-invalid={!plusOk} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={`gl-cap-${celebrationId}`}>{t("groupLink.maxGuests")}</Label>
          <Input id={`gl-cap-${celebrationId}`} inputMode="numeric" placeholder={t("groupLink.noCap")} value={cap} onChange={(e) => { setCap(e.target.value); setSaved(false); }} aria-invalid={!capOk} />
        </div>
        {(!plusOk || !capOk) && <p role="alert" className="text-sm text-[hsl(0_85%_75%)] sm:col-span-2">{t("errors.number")}</p>}
        <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
          <Button variant="outline" onClick={saveLimits} disabled={update.isPending || !plusOk || !capOk}>{t("groupLink.saveLimits")}</Button>
          {saved && <span role="status" className="text-sm text-champagne">{t("common.saved")}</span>}
        </div>
      </div>

      {(update.isError || create.isError) && <p role="alert" className="text-sm text-[hsl(0_85%_75%)]">{t("errors.save")}</p>}
      <div className="flex flex-wrap gap-2">
        <Button variant="ghost" onClick={toggle} disabled={update.isPending}><Power aria-hidden /> {link.active ? t("groupLink.turnOff") : t("groupLink.turnOn")}</Button>
        <Confirm title={t("groupLink.regenTitle")} body={t("groupLink.regenBody")} action={t("groupLink.regen")} onConfirm={() => create.mutate()}
          trigger={<Button variant="ghost" disabled={create.isPending}><RefreshCw aria-hidden /> {t("groupLink.regen")}</Button>} />
      </div>
    </div>
  );
}
