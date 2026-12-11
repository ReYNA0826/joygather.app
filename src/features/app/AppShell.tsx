import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, Outlet } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { Bell, Bot, Camera, CalendarHeart, Gift, Heart, Home, Mail, LogOut, Plus, Settings, ShieldCheck, Sparkles, Trophy, User, TreePine, Hourglass, CalendarDays } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Wordmark } from "@/app/layouts/SiteHeader";
import { LanguageSelector } from "@/app/layouts/HeaderControls";
import { useLanguage } from "@/app/language";
import { useEffects } from "@/design-system/effects/effects-provider";
import { isEffectsLevel } from "@/design-system/effects/effects-prefs";
import { isLanguage } from "@/lib/i18n";
import { useSignOut } from "@/features/auth/AuthListener";
import { adminRoleQuery } from "@/features/admin/api";
import { notificationsQuery, unreadCount } from "@/features/notifications/api";
import { useAppUser } from "./use-app-user";
import { languageSyncAction } from "./preference-sync";
import { useUpdateProfile } from "./profile";

const NAV = [
  { to: "/app", key: "home", icon: Home, exact: true },
  { to: "/app/celebrations", key: "celebrations", icon: CalendarHeart, exact: false },
  { to: "/app/games", key: "games", icon: Trophy, exact: false },
  { to: "/app/profile", key: "profile", icon: User, exact: false },
] as const;

/** Applies the language and effects saved on the profile once, when it first loads. */
function ProfilePrefsSync({ onReady }: { onReady: (ready: boolean) => void }) {
  const { user, profile } = useAppUser();
  const { lang, setLanguage } = useLanguage();
  const update = useUpdateProfile(user.id);
  const { setLevel } = useEffects();
  const done = useRef(false);
  const pendingLanguage = useRef<string | null>(null);
  useEffect(() => {
    const p = profile.data;
    if (!p) { if (!profile.isPending) onReady(true); return; }
    if (done.current) return;
    done.current = true;
    if (isLanguage(p.locale)) { pendingLanguage.current = p.locale; setLanguage(p.locale); }
    if (isEffectsLevel(p.effects_level)) setLevel(p.effects_level);
  }, [profile.data, profile.isPending, setLanguage, setLevel, onReady]);
  // Any language switch inside the app (header selector included) is saved to the profile.
  const { mutate } = update;
  useEffect(() => {
    const p = profile.data;
    if (!p || !done.current) return;
    const action = languageSyncAction(pendingLanguage.current, lang, p.locale);
    if (action === "ready") { pendingLanguage.current = null; onReady(true); }
    if (pendingLanguage.current === null) onReady(true);
    if (action === "save") mutate({ locale: lang });
  }, [lang, profile.data, mutate, onReady]);
  return null;
}

export function CreateMagicButton({ className }: { className?: string }) {
  const { t } = useTranslation("app");
  return (
    <div className={className}>
      <Button asChild size="lg" className="btn-gold w-full">
        <Link to="/app/celebrations/new"><Sparkles aria-hidden /> {t("shell.create")}</Link>
      </Button>
    </div>
  );
}

const linkCls = "flex items-center gap-3 rounded-lg min-h-11 px-3 py-2.5 text-sm text-ivory/80 transition-colors hover:bg-accent hover:text-ivory";
const activeCls = "bg-ruby-deep/80 text-gold-light font-semibold";

export function AppShell() {
  const [ready, setReady] = useState(false);
  const { t } = useTranslation("celebrations");
  return <><ProfilePrefsSync onReady={setReady} />{ready ? <AppShellContent /> : <p role="status" className="p-6 text-muted-foreground">{t("common.loading")}</p>}</>;
}

function AppShellContent() {
  const { t } = useTranslation("app");
  const { t: tc } = useTranslation("cards");
  const { t: ti } = useTranslation("myInvitations");
  const { t: ta } = useTranslation("admin");
  const { user } = useAppUser();
  const adminRole = useQuery(adminRoleQuery(user.id));
  const isAdmin = adminRole.data === true;
  const { t: tm } = useTranslation("memories");
  const { t: tn } = useTranslation("notifications");
  const { t: tt } = useTranslation("traditions");
  const notes = useQuery(notificationsQuery());
  const unread = unreadCount(notes.data ?? []);
  const signOut = useSignOut();
  return (
    <div className="app-shell min-h-screen lg:grid lg:grid-cols-[17rem_minmax(0,1fr)]">
      <a href="#app-main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-50 focus:rounded-md focus:bg-champagne focus:px-3 focus:py-2 focus:text-emerald-deep">
        {t("shell.skip")}
      </a>

      {/* Desktop sidebar */}
      <aside className="app-sidebar sticky top-0 hidden h-screen flex-col border-r border-border px-4 py-6 lg:flex">
        <Link to="/" aria-label="JoyGather" className="px-3"><Wordmark /></Link>
        <CreateMagicButton className="mt-8" />
        <nav aria-label={t("shell.nav")} className="mt-8 flex min-h-0 flex-col gap-1 overflow-y-auto">
          {NAV.map(({ to, key, icon: Icon, exact }) => (
            <Link key={to} to={to} activeOptions={{ exact }} className={linkCls} activeProps={{ className: activeCls, "aria-current": "page" }}>
              <Icon className="size-4" aria-hidden /> {t(`nav.${key}`)}
            </Link>
          ))}
          <Link to="/app/welcome" className={linkCls} activeProps={{ className: activeCls, "aria-current": "page" }}>
            <Bot className="size-4" aria-hidden /> {t("nav.jolly")}
          </Link>
          <Link to="/app/invitations" className={linkCls} activeProps={{ className: activeCls, "aria-current": "page" }}>
            <Mail className="size-4" aria-hidden /> {ti("title")}
          </Link>
          <Link to="/app/memories" className={linkCls} activeProps={{ className: activeCls, "aria-current": "page" }}>
            <Camera className="size-4" aria-hidden /> {tm("title")}
          </Link>
          <Link to="/app/wishes" className={linkCls} activeProps={{ className: activeCls, "aria-current": "page" }}><TreePine className="size-4" aria-hidden /> {tt("wishes.title")}</Link>
          <Link to="/app/capsules" className={linkCls} activeProps={{ className: activeCls, "aria-current": "page" }}><Hourglass className="size-4" aria-hidden /> {tt("capsules.title")}</Link>
          <Link to="/app/advent" className={linkCls} activeProps={{ className: activeCls, "aria-current": "page" }}><CalendarDays className="size-4" aria-hidden /> {tt("advent.title")}</Link>
          <Link to="/app/notifications" className={linkCls} activeProps={{ className: activeCls, "aria-current": "page" }}>
            <Bell className="size-4" aria-hidden /> {tn("title")}
            {unread > 0 && <span className="ml-auto rounded-full bg-champagne px-1.5 text-xs font-semibold text-emerald-deep" aria-label={tn("bell", { count: unread })}>{unread}</span>}
          </Link>
          <Link to="/app/cards" className={linkCls} activeProps={{ className: activeCls, "aria-current": "page" }}>
            <Heart className="size-4" aria-hidden /> {tc("title")}
          </Link>
          <Link to="/app/settings" className={linkCls} activeProps={{ className: activeCls, "aria-current": "page" }}>
            <Settings className="size-4" aria-hidden /> {t("nav.settings")}
          </Link>
          {isAdmin && (
            <Link to="/app/admin" className={linkCls} activeProps={{ className: activeCls, "aria-current": "page" }}>
              <ShieldCheck className="size-4" aria-hidden /> {ta("title")}
            </Link>
          )}
          {isAdmin && (
            <Link to="/app/santa-vip" className={linkCls} activeProps={{ className: activeCls, "aria-current": "page" }}>
              <Gift className="size-4" aria-hidden /> Santa VIP
            </Link>
          )}
        </nav>
        <div className="mt-auto space-y-3">
          <LanguageSelector className="w-fit" />
          <Button variant="ghost" onClick={() => void signOut()} className={linkCls + " w-full justify-start"}>
            <LogOut className="size-4" aria-hidden /> {t("shell.signOut")}
          </Button>
        </div>
      </aside>

      <div className="min-w-0">
        {/* Mobile top bar */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-2 border-b border-border bg-background/85 px-4 backdrop-blur-md lg:hidden">
          <Link to="/" aria-label="JoyGather" className="min-w-0"><Wordmark /></Link>
          <div className="flex shrink-0 items-center gap-1">
            <LanguageSelector />
            {isAdmin && (
              <Button asChild variant="ghost" size="icon" className="min-h-11 min-w-11 rounded-full text-champagne">
                <Link to="/app/santa-vip" aria-label="Santa VIP"><Gift /></Link>
              </Button>
            )}
            <Button asChild variant="ghost" size="icon" className="min-h-11 min-w-11 rounded-full">
              <Link to="/app/welcome" aria-label={t("nav.jolly")}><Bot /></Link>
            </Button>
            <Button asChild variant="ghost" size="icon" className="relative min-h-11 min-w-11 rounded-full">
              <Link to="/app/notifications" aria-label={tn("bell", { count: unread })}>
                <Bell />
                {unread > 0 && <span aria-hidden className="absolute right-0.5 top-0.5 min-w-4 rounded-full bg-champagne px-1 text-[10px] font-semibold leading-4 text-emerald-deep">{unread > 9 ? "9+" : unread}</span>}
              </Link>
            </Button>
            <Button asChild variant="ghost" size="icon" className="min-h-11 min-w-11 rounded-full">
              <Link to="/app/settings" aria-label={t("nav.settings")}><Settings /></Link>
            </Button>
          </div>
        </header>
        <div id="app-main" className="mx-auto w-full max-w-6xl px-4 pb-28 pt-6 sm:px-6 lg:pb-12 lg:pt-10">
          <Outlet />
        </div>
      </div>

      {/* Mobile bottom nav */}
      <nav aria-label={t("shell.nav")} className="app-bottom-nav fixed inset-x-0 bottom-0 z-40 bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden">
        <ul className="grid grid-cols-5">
          {NAV.slice(0, 2).map((item) => <BottomItem key={item.to} item={item} />)}
          <li className="flex justify-center">
            <Link to="/app/celebrations/new" aria-label={t("shell.create")} className="-mt-5 flex flex-col items-center gap-1 text-[11px] text-ivory/80" activeProps={{ className: "text-champagne font-semibold", "aria-current": "page" }}>
              <span className="flex size-12 items-center justify-center nav-fab rounded-full border text-emerald-deep"><Plus aria-hidden /></span>
              {t("nav.create")}
            </Link>
          </li>
          {NAV.slice(2).map((item) => <BottomItem key={item.to} item={item} />)}
        </ul>
      </nav>
    </div>
  );
}

function BottomItem({ item }: { item: (typeof NAV)[number] }) {
  const { to, key: k, icon: Icon, exact } = item;
  const { t } = useTranslation("app");
  return (
    <li>
      <Link to={to} activeOptions={{ exact }} className="flex min-h-14 flex-col items-center justify-center gap-1 text-[11px] text-ivory/70" activeProps={{ className: "text-champagne font-semibold", "aria-current": "page" }}>
        <Icon className="size-5" aria-hidden /> {t(`nav.${k}`)}
      </Link>
    </li>
  );
}
