import { useEffect, useState, type ReactNode } from "react";
import { nativePlatform } from "@/lib/native";
import { socialConfigFromEnv, socialProviders, socialSignIn, type SocialProvider } from "./social";
import { Link, useNavigate, useSearch } from "@tanstack/react-router";
import { useForm, type FieldValues, type Path, type UseFormReturn } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslation } from "react-i18next";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authReturnUrl, nextSearch, takeNextPath } from "@/lib/next-path";
import { supabase } from "@/integrations/supabase/client";
import { useLanguage, useLocalizedMeta } from "@/app/language";
import {
  loginSchema,
  newPasswordSchema,
  resetRequestSchema,
  signupSchema,
} from "@/lib/auth";

function AuthCard({ title, subtitle, children, footer }: { title: string; subtitle: string; children: ReactNode; footer?: ReactNode }) {
  useLocalizedMeta(`${title} · JoyGather`, subtitle);
  return (
    <section className="glow-warm px-4 py-12 sm:py-20">
      <div className="mx-auto w-full max-w-md rounded-2xl border border-border bg-card/80 p-6 shadow-xl backdrop-blur sm:p-8">
        <h1 className="text-3xl text-ivory sm:text-4xl">{title}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{subtitle}</p>
        <div className="mt-6">{children}</div>
        {footer && <div className="mt-6 border-t border-border pt-5 text-sm text-muted-foreground">{footer}</div>}
      </div>
    </section>
  );
}

function Field<T extends FieldValues>({ form, name, label, type = "text", autoComplete }: { form: UseFormReturn<T>; name: Path<T>; label: string; type?: string; autoComplete?: string }) {
  const { t } = useTranslation("app");
  const raw: unknown = form.formState.errors[name]?.message;
  const err = typeof raw === "string" ? raw : undefined;
  const id = `f-${name}`;
  const secret = type === "password";
  const [shown, setShown] = useState(false);
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <div className="relative">
        <Input
          id={id}
          type={secret && shown ? "text" : type}
          autoComplete={autoComplete}
          aria-invalid={err ? true : undefined}
          aria-describedby={err ? `${id}-err` : undefined}
          className={secret ? "h-11 pr-12" : "h-11"}
          {...form.register(name)}
        />
        {secret && (
          <button
            type="button"
            onClick={() => setShown((v) => !v)}
            aria-label={t(shown ? "auth.hidePassword" : "auth.showPassword")}
            aria-pressed={shown}
            className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-md text-muted-foreground hover:text-ivory focus-visible:outline-2 focus-visible:outline-ring"
          >
            {shown ? <EyeOff className="size-5" aria-hidden /> : <Eye className="size-5" aria-hidden />}
          </button>
        )}
      </div>
      {err && (
        <p id={`${id}-err`} role="alert" className="text-sm text-destructive">
          {t(`auth.${err}`)}
        </p>
      )}
    </div>
  );
}

function FormMessage({ kind, children }: { kind: "error" | "success"; children: ReactNode }) {
  return (
    <div role={kind === "error" ? "alert" : "status"} className={kind === "error" ? "rounded-lg border border-destructive px-3 py-2 text-sm text-ivory" : "rounded-lg border border-champagne/60 bg-champagne/10 px-3 py-2 text-sm text-ivory"}>
      {children}
    </div>
  );
}

function SubmitButton({ busy, children }: { busy: boolean; children: ReactNode }) {
  return (
    <Button type="submit" size="lg" className="w-full" disabled={busy} aria-busy={busy}>
      {busy && <Loader2 className="animate-spin" aria-hidden />}
      {children}
    </Button>
  );
}

/** Validated in-app return destination carried in ?next= (login/signup routes validate it too). */
function useAuthNext(): string | undefined {
  const search = useSearch({ strict: false }) as { next?: unknown };
  return nextSearch(search.next).next;
}

const SOCIAL = socialConfigFromEnv(import.meta.env as Record<string, string | undefined>);

function AppleMark() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" fill="currentColor" aria-hidden>
      <path d="M16.37 12.6c.02 2.5 2.2 3.33 2.22 3.34-.02.06-.35 1.2-1.15 2.37-.7 1.02-1.42 2.03-2.56 2.05-1.12.02-1.48-.66-2.76-.66s-1.68.64-2.74.68c-1.1.04-1.94-1.1-2.64-2.11-1.44-2.08-2.54-5.87-1.06-8.43.73-1.27 2.04-2.07 3.46-2.1 1.08-.02 2.1.73 2.76.73.66 0 1.9-.9 3.2-.77.55.02 2.08.22 3.07 1.66-.08.05-1.83 1.07-1.8 3.24zM14.3 5.6c.58-.7.98-1.69.87-2.66-.84.03-1.86.56-2.46 1.26-.54.63-1.02 1.63-.89 2.59.94.07 1.9-.48 2.48-1.19z" />
    </svg>
  );
}
function GoogleMark() {
  return (
    <svg viewBox="0 0 48 48" className="size-5" aria-hidden>
      <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.7 13.3l7.9 6.1C12.5 13.6 17.8 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.7 6c4.5-4.2 6.9-10.3 6.9-17.7z" />
      <path fill="#FBBC05" d="M10.6 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.1C1 16.6 0 20.2 0 24s1 7.4 2.7 10.7l7.9-6.1z" />
      <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.7-6c-2.2 1.5-5 2.3-8.2 2.3-6.2 0-11.5-4.1-13.4-9.9l-7.9 6.1C6.6 42.6 14.6 48 24 48z" />
    </svg>
  );
}

/** "Continue with Apple / Google". Shows only the providers that are configured for this device. */
function SocialButtons() {
  const next = useAuthNext();
  const { t } = useTranslation("app");
  const [busy, setBusy] = useState<SocialProvider | null>(null);
  const [failed, setFailed] = useState<SocialProvider | null>(null);
  // The store app is only known in the browser: decide after mount so server and client HTML match.
  const [providers, setProviders] = useState<SocialProvider[]>(() => socialProviders(SOCIAL, null));
  useEffect(() => setProviders(socialProviders(SOCIAL, nativePlatform())), []);
  if (!providers.length) return null;
  const start = async (provider: SocialProvider) => {
    setBusy(provider);
    setFailed(null);
    const ok = await socialSignIn(provider, SOCIAL, authReturnUrl(window.location.origin, next));
    // On the web a success means the page is leaving; in the app the session listener takes over.
    if (!ok || nativePlatform()) setBusy(null);
    if (!ok) setFailed(provider);
  };
  return (
    <div className="mt-4 space-y-3">
      <div className="flex items-center gap-3 text-xs uppercase tracking-widest text-muted-foreground">
        <span className="h-px flex-1 bg-border" />
        {t("auth.or")}
        <span className="h-px flex-1 bg-border" />
      </div>
      {providers.map((provider) => (
        <Button
          key={provider}
          type="button"
          variant="outline"
          size="lg"
          className={provider === "apple" ? "w-full border-black bg-black text-white hover:bg-black/85 hover:text-white" : "w-full bg-snow text-[#1f1f1f] hover:bg-snow/90 hover:text-[#1f1f1f]"}
          disabled={busy !== null}
          aria-busy={busy === provider}
          onClick={() => void start(provider)}
        >
          {provider === "apple" ? <AppleMark /> : <GoogleMark />}
          {t(`auth.${provider}`)}
        </Button>
      ))}
      {failed && <FormMessage kind="error">{t(`auth.${failed}Error`)}</FormMessage>}
    </div>
  );
}

/** Sends a signed-in account straight to the app (e.g. after Google returns here). */
function useRedirectIfSignedIn() {
  const next = useAuthNext();
  const navigate = useNavigate();
  useEffect(() => {
    const go = (anon: boolean | undefined, has: boolean) => {
      if (has && anon !== true) void navigate({ href: takeNextPath(next), replace: true });
    };
    void supabase.auth.getSession().then(({ data }) => go(data.session?.user.is_anonymous, Boolean(data.session)));
    const { data } = supabase.auth.onAuthStateChange((e, s) => {
      if (e === "SIGNED_IN") go(s?.user.is_anonymous, Boolean(s));
    });
    return () => data.subscription.unsubscribe();
  }, [navigate, next]);
}

export function LoginPage() {
  const next = useAuthNext();
  const { t } = useTranslation("app");
  const navigate = useNavigate();
  useRedirectIfSignedIn();
  const [error, setError] = useState<string | null>(null);
  const form = useForm({ resolver: zodResolver(loginSchema), defaultValues: { email: "", password: "" } });
  const onSubmit = form.handleSubmit(async (v) => {
    setError(null);
    const { error: e } = await supabase.auth.signInWithPassword({ email: v.email, password: v.password });
    if (e) {
      setError(e.code === "email_not_confirmed" ? t("auth.errors.notConfirmed") : t("auth.errors.invalidLogin"));
      return;
    }
    await navigate({ href: takeNextPath(next), replace: true });
  });
  return (
    <AuthCard
      title={t("auth.login.title")}
      subtitle={t("auth.login.subtitle")}
      footer={<>{t("auth.login.noAccount")} <Link to="/auth/signup" search={nextSearch(next)} className="font-semibold text-champagne underline-offset-4 hover:underline">{t("auth.login.toSignup")}</Link></>}
    >
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        <Field form={form} name="email" label={t("auth.email")} type="email" autoComplete="email" />
        <Field form={form} name="password" label={t("auth.password")} type="password" autoComplete="current-password" />
        <div className="text-right text-sm">
          <Link to="/auth/reset" className="text-champagne underline-offset-4 hover:underline">{t("auth.login.forgot")}</Link>
        </div>
        {error && <FormMessage kind="error">{error}</FormMessage>}
        <SubmitButton busy={form.formState.isSubmitting}>{t("auth.login.submit")}</SubmitButton>
      </form>
      <SocialButtons />
    </AuthCard>
  );
}

export function SignupPage() {
  const next = useAuthNext();
  const { t } = useTranslation("app");
  const { lang } = useLanguage();
  useRedirectIfSignedIn();
  const [error, setError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const form = useForm({ resolver: zodResolver(signupSchema), defaultValues: { displayName: "", email: "", password: "", confirm: "" } });
  const onSubmit = form.handleSubmit(async (v) => {
    setError(null);
    const { error: e } = await supabase.auth.signUp({
      email: v.email,
      password: v.password,
      options: { emailRedirectTo: authReturnUrl(window.location.origin, next), data: { display_name: v.displayName, locale: lang } },
    });
    if (e) {
      setError(e.code === "weak_password" ? t("auth.errors.weakPassword") : t("auth.errors.generic"));
      return;
    }
    setSentTo(v.email);
  });
  return (
    <AuthCard
      title={t("auth.signup.title")}
      subtitle={t("auth.signup.subtitle")}
      footer={<>{t("auth.signup.haveAccount")} <Link to="/auth/login" search={nextSearch(next)} className="font-semibold text-champagne underline-offset-4 hover:underline">{t("auth.signup.toLogin")}</Link></>}
    >
      {sentTo ? (
        <FormMessage kind="success">{t("auth.signup.checkEmail", { email: sentTo })}</FormMessage>
      ) : (
        <>
          <form onSubmit={onSubmit} noValidate className="space-y-4">
            <Field form={form} name="displayName" label={t("auth.displayName")} autoComplete="name" />
            <Field form={form} name="email" label={t("auth.email")} type="email" autoComplete="email" />
            <Field form={form} name="password" label={t("auth.passwordNew")} type="password" autoComplete="new-password" />
            <Field form={form} name="confirm" label={t("auth.passwordConfirm")} type="password" autoComplete="new-password" />
            {error && <FormMessage kind="error">{error}</FormMessage>}
            <SubmitButton busy={form.formState.isSubmitting}>{t("auth.signup.submit")}</SubmitButton>
          </form>
          <SocialButtons />
        </>
      )}
    </AuthCard>
  );
}

function ResetRequest() {
  const { t } = useTranslation("app");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState(false);
  const form = useForm({ resolver: zodResolver(resetRequestSchema), defaultValues: { email: "" } });
  const onSubmit = form.handleSubmit(async (v) => {
    setError(false);
    const { error: e } = await supabase.auth.resetPasswordForEmail(v.email, { redirectTo: window.location.origin + "/auth/reset" });
    if (e) setError(true);
    else setSent(true);
  });
  return (
    <AuthCard title={t("auth.reset.title")} subtitle={t("auth.reset.subtitle")} footer={<Link to="/auth/login" className="text-champagne underline-offset-4 hover:underline">{t("auth.reset.back")}</Link>}>
      {sent ? (
        <FormMessage kind="success">{t("auth.reset.sent")}</FormMessage>
      ) : (
        <form onSubmit={onSubmit} noValidate className="space-y-4">
          <Field form={form} name="email" label={t("auth.email")} type="email" autoComplete="email" />
          {error && <FormMessage kind="error">{t("auth.errors.generic")}</FormMessage>}
          <SubmitButton busy={form.formState.isSubmitting}>{t("auth.reset.submit")}</SubmitButton>
        </form>
      )}
    </AuthCard>
  );
}

function ResetNewPassword() {
  const { t } = useTranslation("app");
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  const form = useForm({ resolver: zodResolver(newPasswordSchema), defaultValues: { password: "", confirm: "" } });
  const onSubmit = form.handleSubmit(async (v) => {
    setError(null);
    const { error: e } = await supabase.auth.updateUser({ password: v.password });
    if (e) {
      setError(e.code === "weak_password" ? t("auth.errors.weakPassword") : t("auth.errors.generic"));
      return;
    }
    await navigate({ to: "/app", replace: true });
  });
  return (
    <AuthCard title={t("auth.newPassword.title")} subtitle={t("auth.newPassword.subtitle")}>
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        <Field form={form} name="password" label={t("auth.passwordNew")} type="password" autoComplete="new-password" />
        <Field form={form} name="confirm" label={t("auth.passwordConfirm")} type="password" autoComplete="new-password" />
        {error && <FormMessage kind="error">{error}</FormMessage>}
        <SubmitButton busy={form.formState.isSubmitting}>{t("auth.newPassword.submit")}</SubmitButton>
      </form>
    </AuthCard>
  );
}

/** /auth/reset: request a link, or set a new password after following it. */
export function ResetPage() {
  const [recovery, setRecovery] = useState(false);
  useEffect(() => {
    if (window.location.hash.includes("type=recovery")) setRecovery(true);
    const { data } = supabase.auth.onAuthStateChange((e) => {
      if (e === "PASSWORD_RECOVERY") setRecovery(true);
    });
    return () => data.subscription.unsubscribe();
  }, []);
  return recovery ? <ResetNewPassword /> : <ResetRequest />;
}
