import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { CalendarHeart, MapPin, Plus, Video } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Countdown } from "@/design-system/components/Countdown";
import { formatInZone } from "@/lib/datetime";
import { celebrationsQuery, type Celebration } from "./api";
import { celebrationTypeLabel } from "./schema";

export function CelebrationCard({ c, compact }: { c: Celebration; compact?: boolean }) {
  const { t, i18n } = useTranslation("celebrations");
  const upcoming = new Date(c.starts_at).getTime() > Date.now();
  return (
    <Link to="/app/celebrations/$id" params={{ id: c.id }}
      className="block rounded-2xl border border-border bg-card/50 p-5 transition-colors hover:border-champagne/50 focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-champagne">{celebrationTypeLabel(c, t)}</p>
      <h3 className="mt-1 truncate font-display text-xl text-ivory">{c.title}</h3>
      <p className="mt-1 text-sm text-muted-foreground">{formatInZone(c.starts_at, c.timezone, i18n.language, { dateStyle: "medium", timeStyle: "short" })}</p>
      {c.location_text && (
        <p className="mt-1 flex min-w-0 items-center gap-1.5 text-sm text-muted-foreground">
          {c.location_kind === "virtual" ? <Video className="size-3.5 shrink-0" aria-hidden /> : <MapPin className="size-3.5 shrink-0" aria-hidden />}
          <span className="truncate">{c.location_text}</span>
        </p>
      )}
      {!compact && (upcoming ? <Countdown target={new Date(c.starts_at)} className="mt-4" /> : <p className="mt-4 text-sm text-ivory/70">{t("list.past")}</p>)}
    </Link>
  );
}

export function CelebrationsListPage() {
  const { t } = useTranslation("celebrations");
  const list = useQuery(celebrationsQuery());
  const now = Date.now();
  const data = list.data ?? [];
  const upcoming = data.filter((c) => new Date(c.starts_at).getTime() >= now);
  const past = data.filter((c) => new Date(c.starts_at).getTime() < now).reverse();
  return (
    <div className="space-y-8">
      <header className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-3">
        <div className="min-w-0">
          <h1 className="text-3xl text-ivory sm:text-4xl">{t("list.title")}</h1>
          <p className="mt-2 text-muted-foreground">{t("list.subtitle")}</p>
        </div>
        {data.length > 0 && (
          <Button asChild className="shrink-0"><Link to="/app/celebrations/new"><Plus aria-hidden /> <span className="hidden sm:inline">{t("list.create")}</span><span className="sr-only sm:hidden">{t("list.create")}</span></Link></Button>
        )}
      </header>
      {list.isPending ? (
        <p className="text-muted-foreground" role="status">{t("common.loading")}</p>
      ) : list.isError ? (
        <p role="alert" className="text-[hsl(0_85%_75%)]">{t("errors.load")}</p>
      ) : data.length === 0 ? (
        <section className="glow-warm rounded-2xl border border-border bg-card/50 p-8 text-center">
          <CalendarHeart className="mx-auto size-10 text-champagne" aria-hidden />
          <h2 className="mt-4 text-2xl text-ivory">{t("list.emptyTitle")}</h2>
          <p className="mx-auto mt-2 max-w-md text-muted-foreground">{t("list.emptyBody")}</p>
          <Button asChild size="lg" className="mt-6"><Link to="/app/celebrations/new"><Plus aria-hidden /> {t("list.create")}</Link></Button>
        </section>
      ) : (
        <>
          {upcoming.length > 0 && (
            <section aria-labelledby="up-h" className="space-y-3">
              <h2 id="up-h" className="text-lg text-ivory">{t("list.upcoming")}</h2>
              <div className="grid gap-4 sm:grid-cols-2">{upcoming.map((c) => <CelebrationCard key={c.id} c={c} />)}</div>
            </section>
          )}
          {past.length > 0 && (
            <section aria-labelledby="past-h" className="space-y-3">
              <h2 id="past-h" className="text-lg text-ivory">{t("list.pastTitle")}</h2>
              <div className="grid gap-4 sm:grid-cols-2">{past.map((c) => <CelebrationCard key={c.id} c={c} compact />)}</div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
