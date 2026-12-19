import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { ArrowRight, Bell, CalendarPlus, Crown, Dice5, Gift, Mail, PartyPopper, Plus, Tv } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Countdown } from "@/design-system/components/Countdown";
import { SeasonHero } from "@/design-system/components/SeasonHero";
import { FeatureArt } from "@/design-system/components/FeatureArt";
import { useAppUser } from "./use-app-user";
import { celebrationsQuery } from "@/features/celebrations/api";
import { CelebrationCard } from "@/features/celebrations/CelebrationsListPage";
import { formatInZone } from "@/lib/datetime";
import { isNativeApp } from "@/lib/platform";

const ACTIONS = [
  { key: "invitations", art: "invitation", to: "/app/invitations", tone: "paper" },
  { key: "games", art: "games", to: "/app/games", tone: "wine" },
  { key: "memories", art: "memories", to: "/app/memories", tone: "night" },
] as const;
const TRADITIONS = [
  { key: "wishes", art: "wishes", to: "/app/wishes", tone: "forest" },
  { key: "capsules", art: "capsule", to: "/app/capsules", tone: "paper" },
  { key: "advent", art: "advent", to: "/app/advent", tone: "wine" },
] as const;

export function DashboardPage() {
  const { t, i18n } = useTranslation("app");
  const { t: tt } = useTranslation("traditions");
  const { t: tc } = useTranslation("cards");
  const { t: ts } = useTranslation("santa");
  const { profile } = useAppUser();
  const name = profile.data?.display_name;
  const list = useQuery(celebrationsQuery());
  const all = list.data ?? [];
  const next = all.find(c => new Date(c.starts_at).getTime() > Date.now()) ?? null;
  return <div className="space-y-9">
    <SeasonHero title={t("editorial.title")} subtitle={t("editorial.subtitle")}>
      <Button asChild size="lg" className="btn-ruby min-h-11"><Link to="/app/celebrations/new"><Plus aria-hidden />{t("dashboard.next.cta")}</Link></Button>
    </SeasonHero>
    <div className="flex flex-wrap items-baseline justify-between gap-2">
      <h2 className="text-2xl text-ivory">{name ? t("dashboard.greeting", { name }) : t("dashboard.greetingAnon")}</h2>
      <p className="text-sm text-muted-foreground">{t("dashboard.subtitle")}</p>
    </div>
    <section className="next-celebration" aria-labelledby="next-title">
      <div className="min-w-0">
        <p className="editorial-label">{t("dashboard.next.title")}</p>
        <h2 id="next-title" className="mt-2 break-words text-2xl">{next?.title ?? t("editorial.first")}</h2>
        <p className="mt-2 text-sm text-muted-foreground">{next ? formatInZone(next.starts_at, next.timezone, i18n.language) : t("dashboard.next.body")}</p>
        <Button asChild className="btn-ruby mt-5 min-h-11 rounded-full px-5">{next ? <Link to="/app/celebrations/$id" params={{ id: next.id }}>{t("dashboard.next.open")}<ArrowRight aria-hidden /></Link> : <Link to="/app/celebrations/new">{t("dashboard.next.cta")}<ArrowRight aria-hidden /></Link>}</Button>
      </div>
      {next ? <Countdown target={new Date(next.starts_at)} /> : <FeatureArt kind="invitation" className="next-art" />}
    </section>
    <section aria-labelledby="explore-h">
      <h2 id="explore-h" className="mb-4 flex items-center gap-2 text-2xl text-ivory"><span aria-hidden className="text-gold">✦</span>{t("dashboard.explore.title")}</h2>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Link to="/app/celebrations/new" className="quick-tile"><CalendarPlus aria-hidden /><strong>{t("dashboard.explore.plan")}</strong></Link>
        <Link to="/app/secret-santa" className="quick-tile quick-ruby"><Gift aria-hidden /><strong>{t("dashboard.explore.santa")}</strong></Link>
        <Link to="/app/games" className="quick-tile quick-ivory"><Dice5 aria-hidden /><strong>{t("dashboard.explore.games")}</strong></Link>
        <Link to="/app/cards" className="quick-tile"><Mail aria-hidden /><strong>{t("dashboard.explore.cards")}</strong></Link>
        <Link to="/app/white-elephant" className="quick-tile quick-night"><PartyPopper aria-hidden /><strong>{t("dashboard.explore.elephant")}</strong></Link>
        <Link to="/app/party-tv" className="quick-tile quick-gold"><Tv aria-hidden /><strong>{t("dashboard.explore.tv")}</strong></Link>
      </div>
      {!isNativeApp() && <Link to="/app/plans" className="plus-banner mt-4"><Crown className="size-7 shrink-0 text-gold-light" aria-hidden /><span className="min-w-0"><strong className="block font-heading text-lg">{t("dashboard.plus.title")}</strong><span className="block text-sm text-ivory/85">{t("dashboard.plus.body")}</span></span><span className="plus-go"><ArrowRight className="size-5" aria-hidden /></span></Link>}
    </section>
    <section aria-labelledby="create-h">
      <h2 id="create-h" className="mb-4 text-2xl text-ivory">{t("editorial.create")}</h2>
      <div className="grid gap-4 sm:grid-cols-3">
        {ACTIONS.map(({ key, art, to, tone }) => <Link key={key} to={to} className={`illustrated-tile tile-${tone}`}>
          <FeatureArt kind={art} /><div className="tile-copy"><h3>{t(`dashboard.${key}.title`)}</h3><p>{t(`dashboard.${key}.${key === "memories" ? "body" : "bodyLive"}`)}</p><span className="tile-cta">{t(`dashboard.${key}.cta`)}<ArrowRight className="size-4" aria-hidden /></span></div>
        </Link>)}
      </div>
    </section>
    <section aria-labelledby="traditions-h">
      <h2 id="traditions-h" className="mb-4 text-2xl text-ivory">{t("editorial.traditions")}</h2>
      <div className="grid gap-4 sm:grid-cols-3">{TRADITIONS.map(({ key, art, to, tone }) => <Link key={key} to={to} className={`illustrated-tile tile-${tone} tile-small`}>
        <FeatureArt kind={art} /><div className="tile-copy"><h3>{tt(`${key}.title`)}</h3><p>{tt(`${key}.subtitle`)}</p><span className="tile-cta">{t("editorial.explore")}<ArrowRight className="size-4" aria-hidden /></span></div>
      </Link>)}</div>
    </section>
    <section aria-labelledby="parties-h" className="space-y-4">
      <div className="flex items-center justify-between gap-3"><h2 id="parties-h" className="text-2xl text-ivory">{t("dashboard.parties.title")}</h2>{all.length > 0 && <Link to="/app/celebrations" className="inline-flex min-h-11 items-center text-sm text-champagne">{t("dashboard.parties.all")}<ArrowRight className="ml-2 size-4" aria-hidden /></Link>}</div>
      {list.isPending ? <p role="status">{t("editorial.loading")}</p> : list.isError ? <p role="alert">{t("editorial.error")}</p> : all.length === 0 ? <p className="border-l-2 border-champagne py-2 pl-5 text-sm text-muted-foreground">{t("dashboard.parties.body")}</p> : <div className="grid gap-4 sm:grid-cols-2">{all.slice(0,4).map(c => <CelebrationCard key={c.id} c={c} compact />)}</div>}
    </section>
    <nav className="editorial-links" aria-label={t("editorial.more")}>
      <Link to="/app/cards"><FeatureArt kind="invitation" />{tc("title")}<ArrowRight aria-hidden /></Link>
      <Link to="/app/secret-santa"><FeatureArt kind="gift" />{ts("entry.open")}<ArrowRight aria-hidden /></Link>
      <Link to="/app/notifications"><Bell aria-hidden />{t("dashboard.notifications.title")}<ArrowRight aria-hidden /></Link>
    </nav>
  </div>;
}
