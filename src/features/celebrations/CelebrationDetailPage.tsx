import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { ArrowLeft, MapPin, Send, Shirt, Video } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Countdown } from "@/design-system/components/Countdown";
import { formatInZone } from "@/lib/datetime";
import { celebrationQuery, guestsQuery, type Celebration } from "./api";
import { celebrationTypeLabel, rsvpStats } from "./schema";
import { GuestsTab } from "./GuestsTab";
import { AgendaTab, TasksTab } from "./PlanTabs";
import { SettingsTab } from "./SettingsTab";
import { CoverImage } from "./Cover";
import { StudioTab } from "@/features/invitations/StudioTab";
import { InviteShareButton, InviteShareDialog } from "./InviteShareDialog";

export const DETAIL_TABS = ["overview", "studio", "guests", "agenda", "tasks", "settings"] as const;
export type DetailTab = (typeof DETAIL_TABS)[number];

export function CelebrationDetailPage({ id, tab, onTab }: { id: string; tab: DetailTab; onTab: (t: DetailTab) => void }) {
  const { t, i18n } = useTranslation("celebrations");
  const q = useQuery(celebrationQuery(id));
  const [sharing, setSharing] = useState(false);
  if (q.isPending) return <p role="status" className="text-muted-foreground">{t("common.loading")}</p>;
  if (q.isError || !q.data)
    return (
      <div className="space-y-4">
        <h1 className="text-2xl text-ivory">{t("detail.notFound")}</h1>
        <p className="text-muted-foreground">{t("detail.notFoundBody")}</p>
        <Link to="/app/celebrations" className="text-champagne underline">{t("list.title")}</Link>
      </div>
    );
  const c = q.data;
  return (
    <div className="space-y-6">
      <Link to="/app/celebrations" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-ivory"><ArrowLeft className="size-4" aria-hidden /> {t("list.title")}</Link>
      <CoverImage c={c} />
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-champagne">{celebrationTypeLabel(c, t)}</p>
        <h1 className="mt-1 break-words text-3xl text-ivory sm:text-4xl">{c.title}</h1>
        <p className="mt-2 text-muted-foreground">{formatInZone(c.starts_at, c.timezone, i18n.language)} · {c.timezone.replace(/_/g, " ")}</p>
        <InviteShareButton onClick={() => setSharing(true)} className="mt-4 min-h-11 w-full sm:w-auto" />
      </header>
      <InviteShareDialog celebration={c} open={sharing} onOpenChange={setSharing} onPersonal={() => onTab("guests")} />
      <Tabs value={tab} onValueChange={(v) => onTab(v as DetailTab)}>
        <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          <TabsList className="w-max">
            {DETAIL_TABS.map((k) => <TabsTrigger key={k} value={k} className="min-h-9 px-3">{t(`detail.tabs.${k}`)}</TabsTrigger>)}
          </TabsList>
        </div>
        <TabsContent value="overview" className="mt-6"><Overview c={c} onShare={() => setSharing(true)} /></TabsContent>
        <TabsContent value="studio" className="mt-6"><StudioTab celebration={c} /></TabsContent>
        <TabsContent value="guests" className="mt-6"><GuestsTab celebration={c} /></TabsContent>
        <TabsContent value="agenda" className="mt-6"><AgendaTab celebration={c} /></TabsContent>
        <TabsContent value="tasks" className="mt-6"><TasksTab celebrationId={c.id} /></TabsContent>
        <TabsContent value="settings" className="mt-6"><SettingsTab celebration={c} /></TabsContent>
      </Tabs>
    </div>
  );
}

function Overview({ c, onShare }: { c: Celebration; onShare: () => void }) {
  const { t } = useTranslation("celebrations");
  const guests = useQuery(guestsQuery(c.id));
  const list = guests.data ?? [];
  const stats = rsvpStats(list.length, list.flatMap((g) => (g.response && g.response.status !== "pending" ? [g.response] : [])));
  const upcoming = new Date(c.starts_at).getTime() > Date.now();
  const tiles = [
    ["yes", stats.yes], ["maybe", stats.maybe], ["no", stats.no], ["pending", stats.pending],
  ] as const;
  return (
    <div className="space-y-5">
      {guests.isSuccess && list.length === 0 && (
        <section aria-labelledby="share-empty-h" className="rounded-2xl border border-champagne/40 bg-champagne/10 p-5">
          <h2 id="share-empty-h" className="text-lg text-ivory">{t("shareDialog.emptyTitle")}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{t("shareDialog.emptyBody")}</p>
          <Button onClick={onShare} className="mt-4 min-h-11"><Send aria-hidden /> {t("shareDialog.button")}</Button>
        </section>
      )}
      <section className="glow-warm rounded-2xl border border-border bg-card/50 p-5">
        <h2 className="text-lg text-ivory">{upcoming ? t("detail.countdown") : t("list.past")}</h2>
        {upcoming && <Countdown target={new Date(c.starts_at)} size="lg" className="mt-4" />}
      </section>
      <section aria-labelledby="rsvp-h" className="rounded-2xl border border-border bg-card/50 p-5">
        <h2 id="rsvp-h" className="text-lg text-ivory">{t("detail.rsvp")}</h2>
        <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
          {tiles.map(([k, v]) => (
            <div key={k} className="rounded-xl border border-border bg-background/40 p-3">
              <dt className="text-xs text-muted-foreground">{t(`status.${k}`)}</dt>
              <dd className="mt-1 font-display text-2xl text-ivory">{v}</dd>
            </div>
          ))}
          <div className="col-span-2 rounded-xl border border-champagne/40 bg-champagne/10 p-3 sm:col-span-1">
            <dt className="text-xs text-champagne">{t("detail.attendees")}</dt>
            <dd className="mt-1 font-display text-2xl text-ivory">{stats.attendees}</dd>
          </div>
        </dl>
        <p className="mt-3 text-xs text-muted-foreground">{t("detail.attendeesHint", { count: list.length })}</p>
      </section>
      <section className="grid gap-3 rounded-2xl border border-border bg-card/50 p-5 text-sm text-ivory/85">
        {c.location_text || c.location_url ? (
          <p className="flex min-w-0 items-start gap-2">
            {c.location_kind === "virtual" ? <Video className="mt-0.5 size-4 shrink-0 text-champagne" aria-hidden /> : <MapPin className="mt-0.5 size-4 shrink-0 text-champagne" aria-hidden />}
            <span className="min-w-0 break-words">{c.location_text || c.location_url}</span>
          </p>
        ) : <p className="text-muted-foreground">{t("detail.noLocation")}</p>}
        {c.dress_code && <p className="flex items-start gap-2"><Shirt className="mt-0.5 size-4 shrink-0 text-champagne" aria-hidden /> {c.dress_code}</p>}
        {c.description && <p className="whitespace-pre-line text-muted-foreground">{c.description}</p>}
      </section>
    </div>
  );
}
