import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { CalendarHeart, CreditCard, Dices, Gift, Loader2, Mail, RefreshCw, ShieldCheck, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLocalizedMeta } from "@/app/language";
import { useAppUser } from "@/features/app/use-app-user";
import { SantaVipShortcut } from "@/features/santa-vip/SantaVipShortcut";
import { adminOverviewQuery, adminRoleQuery, type AdminOverview } from "./api";

const panel = "rounded-2xl border border-border bg-card/50 p-5 sm:p-6";

export function AdminPage() {
  const { t } = useTranslation("admin");
  const { user } = useAppUser();
  useLocalizedMeta(`${t("title")} · JoyGather`, t("intro"));
  const role = useQuery(adminRoleQuery(user.id));
  const isAdmin = role.data === true;
  const overview = useQuery(adminOverviewQuery(isAdmin));

  if (role.isPending) return <p role="status" className="text-muted-foreground">{t("loading")}</p>;
  if (role.isError) return <p role="alert" className="text-destructive">{t("error")}</p>;
  if (!isAdmin) {
    return (
      <section className="mx-auto max-w-lg py-12 text-center">
        <ShieldCheck className="mx-auto size-10 text-champagne" aria-hidden />
        <h1 className="mt-4 text-3xl text-ivory">{t("denied.title")}</h1>
        <p className="mt-3 text-muted-foreground">{t("denied.body")}</p>
        <Button asChild variant="outline" className="mt-6"><Link to="/app">{t("denied.back")}</Link></Button>
      </section>
    );
  }

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-champagne"><ShieldCheck className="size-4" aria-hidden /> {t("eyebrow")}</p>
          <h1 className="mt-2 text-3xl text-ivory sm:text-4xl">{t("title")}</h1>
          <p className="mt-2 max-w-2xl text-muted-foreground">{t("intro")}</p>
        </div>
        <Button variant="outline" size="sm" onClick={() => void overview.refetch()} disabled={overview.isFetching}>
          <RefreshCw className={overview.isFetching ? "animate-spin" : undefined} aria-hidden /> {t("refresh")}
        </Button>
      </header>

      <SantaVipShortcut />

      {overview.isPending && <p role="status" className="flex items-center gap-2 text-muted-foreground"><Loader2 className="size-4 animate-spin" aria-hidden /> {t("loading")}</p>}
      {overview.isError && <p role="alert" className="text-destructive">{t("error")}</p>}
      {overview.data && <Overview data={overview.data} />}
    </div>
  );
}

function Overview({ data }: { data: AdminOverview }) {
  const { t, i18n } = useTranslation("admin");
  const stats = [
    { key: "accounts", value: data.totals.accounts, icon: Users },
    { key: "celebrations", value: data.totals.celebrations, icon: CalendarHeart },
    { key: "guests", value: data.totals.guests, icon: Mail },
    { key: "publishedInvitations", value: data.totals.publishedInvitations, icon: ShieldCheck },
    { key: "cards", value: data.totals.cards, icon: CreditCard },
    { key: "santaGroups", value: data.totals.santaGroups, icon: Gift },
    { key: "elephantGames", value: data.totals.elephantGames, icon: Dices },
  ] as const;
  const date = (value: string, withTime = false) => new Intl.DateTimeFormat(i18n.language, withTime ? { dateStyle: "medium", timeStyle: "short" } : { dateStyle: "medium" }).format(new Date(value));

  return (
    <>
      <section aria-labelledby="admin-totals">
        <h2 id="admin-totals" className="text-xl text-ivory">{t("totals.title")}</h2>
        <dl className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {stats.map(({ key, value, icon: Icon }) => (
            <div key={key} className="rounded-2xl border border-border bg-card/50 p-4">
              <dt className="flex items-center gap-2 text-xs text-muted-foreground"><Icon className="size-4 shrink-0 text-champagne" aria-hidden /> {t(`totals.${key}`)}</dt>
              <dd className="mt-2 font-display text-3xl text-ivory">{new Intl.NumberFormat(i18n.language).format(value)}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="admin-accounts" className={panel}>
        <h2 id="admin-accounts" className="text-xl text-ivory">{t("accounts.title")}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{t("accounts.body")}</p>
        {data.accounts.length === 0 ? <p className="mt-4 text-sm text-muted-foreground">{t("accounts.empty")}</p> : (
          <ul className="mt-4 divide-y divide-border">
            {data.accounts.map((account) => (
              <li key={account.id} className="flex flex-wrap items-center justify-between gap-2 py-3 first:pt-0 last:pb-0">
                <div className="min-w-0">
                  <p className="break-words font-semibold text-ivory">{account.name || t("accounts.unnamed")}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">{t("joined", { date: date(account.createdAt) })}</p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {account.roles.length === 0 && <span className="rounded-full border border-border px-2.5 py-0.5 text-xs text-muted-foreground">{t("roles.none")}</span>}
                  {account.roles.map((role) => <span key={role} className="rounded-full border border-champagne/50 px-2.5 py-0.5 text-xs text-champagne">{t(`roles.${role}`)}</span>)}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="admin-celebrations" className={panel}>
        <h2 id="admin-celebrations" className="text-xl text-ivory">{t("celebrations.title")}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{t("celebrations.body")}</p>
        {data.celebrations.length === 0 ? <p className="mt-4 text-sm text-muted-foreground">{t("celebrations.empty")}</p> : (
          <ul className="mt-4 space-y-3">
            {data.celebrations.map((celebration) => (
              <li key={celebration.id} className="rounded-xl border border-border bg-background/30 p-4">
                <p className="break-words font-display text-lg text-ivory">{celebration.title}</p>
                <p className="mt-1 text-sm text-muted-foreground">{t("celebrations.owner", { name: celebration.ownerName || t("accounts.unnamed") })}</p>
                <p className="mt-1 text-xs text-champagne">{t("celebrations.date", { date: date(celebration.startsAt, true) })}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
      <p className="text-xs text-muted-foreground">{t("privacy")}</p>
    </>
  );
}
