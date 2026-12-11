import { useCallback, useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useTranslation } from "react-i18next";
import { Check, Crown, Loader2, Sparkles as SparklesIcon } from "lucide-react";
import type { Package } from "@revenuecat/purchases-js";
import { Button } from "@/components/ui/button";
import { Garland, GoldDivider, Sparkles } from "@/design-system/components/Festive";
import { useLocalizedMeta } from "@/app/language";
import { useAppUser } from "@/features/app/use-app-user";
import { getBillingConfig, refreshBilling } from "@/lib/billing.functions";
import { canPurchaseSandbox, sortPackages } from "./constants";
import { safeManagementUrl } from "./verification";

type State =
  | { kind: "loading" }
  | { kind: "notConfigured" }
  | { kind: "error" }
  | { kind: "ready"; packages: Package[]; premium: boolean; expires: string | null; sandbox: boolean };

type Notice = "restoring" | "restorePremium" | "restoreFree" | "environmentMismatch" | "verificationError" | "success" | "pendingVerification" | "purchaseError" | "sandboxOnly";
const errorNotices: readonly Notice[] = ["environmentMismatch", "verificationError", "purchaseError"];

export function PlansPage() {
  const { t, i18n } = useTranslation("billing");
  const { user } = useAppUser();
  useLocalizedMeta(`${t("title")} · JoyGather`, t("intro"));
  const qc = useQueryClient();
  const verify = useServerFn(refreshBilling);
  const [verified, setVerified] = useState<boolean | null>(null);
  const [managementUrl, setManagementUrl] = useState<string | null>(null);
  const fetchConfig = useServerFn(getBillingConfig);
  const config = useQuery({ queryKey: ["billing-config"], queryFn: () => fetchConfig(), staleTime: 5 * 60_000 });
  const [state, setState] = useState<State>({ kind: "loading" });
  const [buying, setBuying] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const restoreInFlight = useRef(false);

  const load = useCallback(async (apiKey: string) => {
    try {
      const { getPurchases } = await import("./revenuecat");
      const p = await getPurchases(apiKey, user.id);
      // Registers this account with RevenueCat so the server check can find it (a never-seen customer answers 404).
      await p.getCustomerInfo().catch(() => undefined);
      const [offerings, info] = await Promise.all([p.getOfferings(), verify({ data: { force: true } })]);
      setVerified(info.verified);
      if (!info.verified) setNotice("reason" in info && info.reason === "environmentMismatch" ? "environmentMismatch" : "verificationError");
      setManagementUrl(safeManagementUrl(info.managementUrl));
      setState({
        kind: "ready",
        packages: sortPackages(offerings.all["default"]?.availablePackages ?? []),
        premium: info.verified && info.premium,
        expires: info.expiresAt,
        sandbox: p.isSandbox(),
      });
    } catch (e) {
      void e;
      setState({ kind: "error" });
    }
  }, [user.id, verify]);

  useEffect(() => {
    if (config.isError) { setState({ kind: "error" }); return; }
    if (!config.data) return;
    if (!config.data.apiKey) { setState({ kind: "notConfigured" }); return; }
    void load(config.data.apiKey);
  }, [config.data, config.isError, load]);

  async function buy(pkg: Package) {
    const apiKey = config.data?.apiKey;
    if (!apiKey || state.kind !== "ready" || !canPurchaseSandbox(verified, state.sandbox, state.premium, buying !== null || refreshing, config.data?.sandboxAllowed ?? false)) return;
    setBuying(pkg.identifier); setNotice(null);
    try {
      const { getPurchases } = await import("./revenuecat");
      const p = await getPurchases(apiKey, user.id);
      // Registers this account with RevenueCat so the server check can find it (a never-seen customer answers 404).
      await p.getCustomerInfo().catch(() => undefined);
      if (!p.isSandbox()) { setNotice("sandboxOnly"); return; }
      await p.purchase({ rcPackage: pkg, selectedLocale: i18n.language.startsWith("en") ? "en" : "es", ...(user.email ? { customerEmail: user.email } : {}) });
      const result = await verify({ data: { force: true } });
      setNotice(result.verified && result.premium ? "success" : "pendingVerification");
      await qc.invalidateQueries({ queryKey: ["billing-access", user.id] });
      await load(apiKey);
    } catch (e) {
      const code = (e as { errorCode?: number }).errorCode;
      if (code !== 1) { setNotice("purchaseError"); }
    } finally { setBuying(null); }
  }

  async function restore() {
    if (restoreInFlight.current || buying) return;
    restoreInFlight.current = true;
    setRefreshing(true); setNotice("restoring");
    try {
      const result = await verify({ data: { force: true } });
      setVerified(result.verified);
      setManagementUrl(safeManagementUrl(result.managementUrl));
      setState((current) => current.kind === "ready" ? { ...current, premium: result.verified && result.premium, expires: result.expiresAt } : current);
      setNotice(result.verified ? result.premium ? "restorePremium" : "restoreFree" : "reason" in result && result.reason === "environmentMismatch" ? "environmentMismatch" : "verificationError");
      await qc.invalidateQueries({ queryKey: ["billing-access", user.id] });
    } catch {
      setVerified(false); setManagementUrl(null);
      setState((current) => current.kind === "ready" ? { ...current, premium: false, expires: null } : current);
      setNotice("verificationError");
    }
    finally { restoreInFlight.current = false; setRefreshing(false); }
  }

  const fmtDate = (iso: string) => new Intl.DateTimeFormat(i18n.language, { dateStyle: "long" }).format(new Date(iso));

  return (
    <div className="space-y-8">
      <header className="tv-hero">
        <Garland /><Sparkles />
        <div className="relative z-10 text-center">
          <p className="inline-flex items-center gap-2 rounded-full border border-gold/50 bg-ruby-deep/70 px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-gold-light"><Crown className="size-3.5" aria-hidden /> {t("eyebrow")}</p>
          <h1 className="text-gold-shine mt-4 pb-1 text-4xl font-semibold sm:text-5xl">{t("heroTitle")}</h1>
          <GoldDivider className="mt-2" />
          <p className="mx-auto mt-3 max-w-md text-ivory/90">{t("heroTagline")}</p>
        </div>
      </header>
      <p className="max-w-2xl text-sm text-muted-foreground">{t("intro")}</p>

      {state.kind === "ready" && <p className="text-sm text-muted-foreground">{t(state.sandbox ? "sandboxNotice" : "sandboxOnly")}</p>}
      {notice && <p role={errorNotices.includes(notice) ? "alert" : "status"} className="rounded-lg border border-border bg-card/60 p-4 text-ivory">{t(notice)}</p>}

      {state.kind === "loading" && !notice && <p role="status" className="flex items-center gap-2 text-muted-foreground"><Loader2 className="size-4 animate-spin" aria-hidden /> {t("loading")}</p>}
      {state.kind === "notConfigured" && <p className="rounded-lg border border-border bg-card/50 p-4 text-muted-foreground">{t("notConfigured")}</p>}
      {state.kind === "error" && (
        <div role={notice ? undefined : "alert"} className="rounded-lg border border-border bg-card/50 p-4">
          <p className="text-ivory">{t("loadError")}</p>
          <Button variant="outline" className="mt-3 bg-transparent" onClick={() => { const k = config.data?.apiKey; if (k) { setState({ kind: "loading" }); void load(k); } }}>{t("retry")}</Button>
        </div>
      )}

      {state.kind === "ready" && state.premium && (
        <section className="plan-card plan-featured">
          <h2 className="flex items-center gap-2 text-xl text-ivory"><Crown className="size-5 text-gold" aria-hidden /> {t("activeTitle")}</h2>
          <p className="mt-2 text-ivory/85">{state.expires ? t("activeUntil", { date: fmtDate(state.expires) }) : t("activeBody")}</p>
        </section>
      )}

      <div className="flex flex-wrap gap-3">
        <Button variant="outline" disabled={buying !== null || refreshing} onClick={() => void restore()}>{refreshing && <Loader2 className="animate-spin" aria-hidden />}{t("refreshStatus")}</Button>
        {managementUrl && <Button asChild variant="outline"><a href={managementUrl} target="_blank" rel="noopener noreferrer">{t("manage")}</a></Button>}
      </div>
      {!managementUrl && <p className="text-sm text-muted-foreground">{t("managementUnavailable")}</p>}
      <p className="text-sm text-muted-foreground">{t("checkoutPaused")}</p>
      <h2 className="flex items-center gap-2 text-2xl text-ivory"><span aria-hidden className="text-gold">✦</span>{t("choose")}</h2>
      <div className="grid items-start gap-5 md:grid-cols-3">
        <section className="plan-card">
          <h3 className="font-heading text-xl text-ivory">{t("free.name")}</h3>
          <p className="mt-1 text-3xl font-semibold text-ivory">{t("free.price")}</p>
          <Features list={t("free.features", { returnObjects: true }) as string[]} />
          {state.kind === "ready" && verified === true && !state.premium && <p className="mt-4 text-sm font-semibold text-gold-light">{t("currentPlan")}</p>}
        </section>
        {state.kind === "ready" && state.packages.map((pkg) => {
          const annual = pkg.identifier === "$rc_annual";
          return (
            <section key={pkg.identifier} className={annual ? "plan-card plan-featured" : "plan-card plan-premium"}>
              {annual && <p className="plan-ribbon"><SparklesIcon className="size-3.5" aria-hidden />{t("bestValue")}</p>}
              <h3 className="flex items-center gap-2 font-heading text-xl text-ivory"><Crown className="size-5 text-gold" aria-hidden />{annual ? t("annual") : pkg.identifier === "$rc_monthly" ? t("monthly") : pkg.webBillingProduct.title}</h3>
              <p className="text-gold-shine mt-1 text-3xl font-semibold">{pkg.webBillingProduct.currentPrice.formattedPrice}<span className="text-base font-normal text-ivory/70" style={{ WebkitTextFillColor: "currentcolor" }}> {annual ? t("perYear") : pkg.identifier === "$rc_monthly" ? t("perMonth") : ""}</span></p>
              <Features gold list={t("premiumFeatures", { returnObjects: true }) as string[]} />
              <Button className={`${annual ? "btn-gold" : "btn-ruby"} mt-5 w-full rounded-full`} disabled={!canPurchaseSandbox(verified, state.sandbox, state.premium, buying !== null || refreshing, config.data?.sandboxAllowed ?? false)} onClick={() => void buy(pkg)}>
                {buying === pkg.identifier ? <Loader2 className="animate-spin" aria-hidden /> : <Crown aria-hidden />}
                {state.premium ? t("alreadyPremium") : t("subscribe")}
              </Button>
            </section>
          );
        })}
      </div>
      {state.kind === "ready" && state.packages.length === 0 && <p className="text-muted-foreground">{t("noPackages")}</p>}
      <p className="text-xs text-muted-foreground">{t("fineprint")}</p>
    </div>
  );
}

function Features({ list, gold }: { list: string[]; gold?: boolean }) {
  return (
    <ul className={`mt-4 space-y-2 text-sm ${gold ? "text-ivory/90" : "text-muted-foreground"}`}>
      {list.map((f) => <li key={f} className="grid grid-cols-[auto_minmax(0,1fr)] gap-2"><Check className={`mt-0.5 size-4 ${gold ? "text-gold" : "text-champagne"}`} aria-hidden /><span>{f}</span></li>)}
    </ul>
  );
}
