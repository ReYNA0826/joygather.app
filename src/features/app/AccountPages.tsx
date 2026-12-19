import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { Crown, Loader2, LogOut, ShieldCheck } from "lucide-react";
import { AccountDataCard } from "@/features/account/AccountDataCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useLanguage, useLocalizedMeta } from "@/app/language";
import { useEffects } from "@/design-system/effects/effects-provider";
import { EFFECTS_LEVELS, type EffectsLevel } from "@/design-system/effects/effects-prefs";
import { displayNameSchema } from "@/lib/auth";
import type { Language } from "@/lib/i18n";
import { useSignOut } from "@/features/auth/AuthListener";
import { CleanupStatus } from "@/features/memories/CleanupStatus";
import { adminRoleQuery } from "@/features/admin/api";
import { useUpdateProfile } from "./profile";
import { useAppUser } from "./use-app-user";
import { cn } from "@/lib/utils";
import { isNativeApp } from "@/lib/platform";

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-border bg-card/50 p-5 sm:p-6">
      <h2 className="text-xl text-ivory">{title}</h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function SignOutCard() {
  const { t } = useTranslation("app");
  const signOut = useSignOut();
  return (
    <Button variant="outline" className="bg-transparent" onClick={() => void signOut()}>
      <LogOut aria-hidden /> {t("shell.signOut")}
    </Button>
  );
}

function NameForm() {
  const { t } = useTranslation("app");
  const { user, profile } = useAppUser();
  const update = useUpdateProfile(user.id);
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  useEffect(() => setName(profile.data?.display_name ?? ""), [profile.data?.display_name]);
  return (
    <form
      noValidate
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        setSaved(false);
        const parsed = displayNameSchema.safeParse(name);
        if (!parsed.success) {
          setError(t(`auth.${parsed.error.issues[0]?.message ?? "errors.generic"}`));
          return;
        }
        setError(null);
        update.mutate({ display_name: parsed.data }, { onSuccess: () => setSaved(true), onError: () => setError(t("auth.errors.generic")) });
      }}
    >
      <Label htmlFor="display-name">{t("auth.displayName")}</Label>
      <Input id="display-name" value={name} onChange={(e) => setName(e.target.value)} className="h-11" aria-invalid={error ? true : undefined} aria-describedby={error ? "display-name-err" : undefined} autoComplete="name" />
      {error && <p id="display-name-err" role="alert" className="text-sm text-destructive">{error}</p>}
      {saved && <p role="status" className="text-sm text-champagne">{t("account.saved")}</p>}
      <Button type="submit" disabled={update.isPending}>
        {update.isPending && <Loader2 className="animate-spin" aria-hidden />} {t("account.save")}
      </Button>
    </form>
  );
}

function OptionGroup<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: { id: T; label: string; hint?: string }[]; onChange: (v: T) => void }) {
  return (
    <div role="radiogroup" aria-label={label} className="grid gap-2 sm:grid-cols-3">
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          role="radio"
          aria-checked={value === o.id}
          onClick={() => onChange(o.id)}
          className={cn("rounded-xl border px-4 py-3 text-left transition-colors", value === o.id ? "border-champagne bg-champagne/10" : "border-border hover:bg-accent")}
        >
          <span className="block text-sm font-semibold text-ivory">{o.label}</span>
          {o.hint && <span className="mt-0.5 block text-xs text-muted-foreground">{o.hint}</span>}
        </button>
      ))}
    </div>
  );
}

function PreferencesCards() {
  const { t } = useTranslation("app");
  const { t: tc } = useTranslation();
  const { user } = useAppUser();
  const update = useUpdateProfile(user.id);
  const { lang, setLanguage } = useLanguage();
  const { level, setLevel } = useEffects();
  return (
    <>
      <Card title={t("account.language")}>
        <OptionGroup<Language>
          label={t("account.language")}
          value={lang}
          options={[{ id: "es", label: "Español" }, { id: "en", label: "English" }]}
          onChange={(v) => {
            setLanguage(v);
            update.mutate({ locale: v });
          }}
        />
      </Card>
      <Card title={t("account.effects")}>
        <OptionGroup<EffectsLevel>
          label={t("account.effects")}
          value={level}
          options={EFFECTS_LEVELS.map((l) => ({ id: l, label: tc(`effects.${l}`), hint: tc(`effects.${l}Hint`) }))}
          onChange={(v) => {
            setLevel(v);
            update.mutate({ effects_level: v });
          }}
        />
      </Card>
      {update.isError && <p role="alert" className="text-sm text-destructive">{t("auth.errors.generic")}</p>}
    </>
  );
}

/** The way into Plans. Shown in Profile (bottom tab) and Settings (gear) so nobody has to hunt for it. */
function PlansCard() {
  const { t: tb } = useTranslation("billing");
  if (isNativeApp()) return null;
  return (
    <Card title={tb("title")}>
      <p className="text-sm text-muted-foreground">{tb("settingsBody")}</p>
      <Button asChild variant="outline" className="mt-4 bg-transparent"><Link to="/app/plans"><Crown aria-hidden /> {tb("title")}</Link></Button>
    </Card>
  );
}

export function ProfilePage() {
  const { t } = useTranslation("app");
  const { user } = useAppUser();
  useLocalizedMeta(`${t("nav.profile")} · JoyGather`, t("account.profileSubtitle"));
  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-3xl text-ivory sm:text-4xl">{t("nav.profile")}</h1>
        <p className="mt-2 break-all text-sm text-muted-foreground">{user.email}</p>
      </header>
      <Card title={t("account.yourName")}><NameForm /></Card>
      <PlansCard />
      <PreferencesCards />
      <SignOutCard />
    </div>
  );
}

export function SettingsPage() {
  const { t } = useTranslation("app");
  const { t: ta } = useTranslation("admin");
  const { user } = useAppUser();
  const adminRole = useQuery(adminRoleQuery(user.id));
  useLocalizedMeta(`${t("nav.settings")} · JoyGather`, t("account.settingsSubtitle"));
  return (
    <div className="space-y-6">
      <h1 className="text-3xl text-ivory sm:text-4xl">{t("nav.settings")}</h1>
      <Card title={t("account.yourName")}><NameForm /></Card>
      <PreferencesCards />
      <PlansCard />
      {adminRole.data === true && (
        <Card title={ta("title")}>
          <p className="text-sm text-muted-foreground">{ta("intro")}</p>
          <Button asChild variant="outline" className="mt-4 bg-transparent"><Link to="/app/admin"><ShieldCheck aria-hidden /> {ta("title")}</Link></Button>
        </Card>
      )}
      <CleanupStatus />
      <AccountDataCard />
      <SignOutCard />
    </div>
  );
}
