import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { Loader2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { useConfetti } from "@/design-system/effects/confetti";
import { publicUrl } from "@/lib/site";
import { groupRsvpSchema, RSVP_STATUSES, type GroupRsvpForm } from "@/features/celebrations/schema";
import { normalizeDesign } from "@/features/invitations/design";
import { InvitationCard } from "@/features/invitations/InvitationCard";
import { ChoiceField, TextAreaField, TextField } from "@/features/celebrations/fields";
import { InvitationDetails, type InvitationData } from "./InvitePage";

interface GroupInvitation {
  celebration: InvitationData["celebration"];
  design: unknown;
  max_plus_ones: number;
  full: boolean;
}

/* The personal link a visitor got after replying, remembered on this device so reopening the
   group link takes them back to their own reply instead of creating a duplicate guest. */
const storeKey = (token: string) => `jg-group-reply:${token}`;
function rememberGroupReply(groupToken: string, personalToken: string) {
  try { localStorage.setItem(storeKey(groupToken), personalToken); } catch { /* storage blocked */ }
}
function storedGroupReply(groupToken: string): string | null {
  try {
    const v = localStorage.getItem(storeKey(groupToken));
    return v && /^[0-9a-f]{64}$/.test(v) ? v : null;
  } catch { return null; }
}

const groupInvitationQuery = (token: string) => ({
  queryKey: ["group-invitation", token],
  queryFn: async () => {
    const { data, error } = await supabase.rpc("get_group_invitation", { _token: token });
    if (error) throw new Error(error.message);
    return (data as unknown as GroupInvitation | null) ?? null;
  },
  retry: false,
});

export function GroupInvitePage({ token }: { token: string }) {
  const { t } = useTranslation("celebrations");
  const q = useQuery(groupInvitationQuery(token));
  const [personal, setPersonal] = useState<string | null>(() => storedGroupReply(token));
  const [another, setAnother] = useState(false);
  if (q.isPending) return <main className="flex min-h-[60vh] items-center justify-center"><Loader2 className="size-6 animate-spin text-champagne" aria-label={t("common.loading")} /></main>;
  if (q.isError || !q.data)
    return (
      <main className="mx-auto max-w-md px-4 py-20 text-center">
        <h1 className="text-3xl text-ivory">{t("invite.invalidTitle")}</h1>
        <p className="mt-3 text-muted-foreground">{t("invite.invalidBody")}</p>
        <Button asChild variant="outline" className="mt-8"><Link to="/">{t("invite.home")}</Link></Button>
      </main>
    );
  const inv = q.data;
  const c = inv.celebration;
  return (
    <main className="surface-night relative overflow-hidden px-4 pb-20 pt-10">
      <div className="mx-auto max-w-xl">
        <p className="text-center text-xs font-semibold uppercase tracking-[0.22em] text-champagne">{t("groupInvite.eyebrow")}</p>
        {inv.design != null ? (
          <>
            <h1 className="sr-only">{c.title}</h1>
            <InvitationCard design={normalizeDesign(inv.design)} data={c} className="mt-6" />
          </>
        ) : (
          <h1 className="mt-3 text-center text-3xl text-ivory sm:text-5xl">{c.title}</h1>
        )}
        <div className="mt-10 space-y-6">
          <InvitationDetails c={c} />
          {personal && !another ? (
            <AlreadyReplied personal={personal} onAnother={() => setAnother(true)} />
          ) : inv.full ? (
            <section className="rounded-2xl border border-border bg-card/60 p-5 text-center" role="status">
              <h2 className="text-xl text-ivory">{t("groupInvite.fullTitle")}</h2>
              <p className="mt-2 text-sm text-muted-foreground">{t("groupInvite.fullBody")}</p>
            </section>
          ) : (
            <GroupRsvp token={token} maxPlusOnes={inv.max_plus_ones}
              onDone={(p) => { rememberGroupReply(token, p); setPersonal(p); setAnother(false); }} />
          )}
        </div>
      </div>
    </main>
  );
}

function AlreadyReplied({ personal, onAnother }: { personal: string; onAnother: () => void }) {
  const { t } = useTranslation("celebrations");
  const url = publicUrl(`/i/${personal}`);
  return (
    <section className="glow-warm rounded-2xl border border-champagne/40 bg-card/70 p-6 text-center" role="status">
      <Sparkles className="mx-auto size-8 text-champagne" aria-hidden />
      <h2 className="mt-3 text-2xl text-ivory">{t("groupInvite.repliedTitle")}</h2>
      <p className="mt-2 text-sm text-muted-foreground">{t("groupInvite.repliedBody")}</p>
      <Input readOnly value={url} aria-label={t("groupInvite.personalLabel")} onFocus={(e) => e.currentTarget.select()} className="mt-4" />
      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        <Button asChild><Link to="/i/$token" params={{ token: personal }}>{t("groupInvite.openPersonal")}</Link></Button>
        <Button variant="outline" onClick={onAnother}>{t("groupInvite.another")}</Button>
      </div>
      <div className="mt-6 border-t border-border pt-5">
        <p className="text-sm text-ivory">{t("invite.ctaQuestion")}</p>
        <Button asChild variant="outline" className="mt-3"><Link to="/auth/signup">{t("invite.ctaButton")}</Link></Button>
      </div>
    </section>
  );
}

const ERROR_KEYS: Record<string, string> = {
  rate_limited: "groupInvite.rateLimited", taken: "groupInvite.taken", full: "groupInvite.fullBody",
  email: "errors.email", name: "errors.required", invalid: "invite.invalidBody",
};

function GroupRsvp({ token, maxPlusOnes, onDone }: { token: string; maxPlusOnes: number; onDone: (personal: string) => void }) {
  const { t } = useTranslation("celebrations");
  const fire = useConfetti();
  const form = useForm<GroupRsvpForm>({
    resolver: zodResolver(groupRsvpSchema),
    defaultValues: { name: "", email: "", phone: "", status: "yes", plus_ones: "0", dietary_notes: "", bringing: "", message: "" },
  });
  const status = form.watch("status");
  const submit = useMutation({
    mutationFn: async (v: GroupRsvpForm) => {
      const { data, error } = await supabase.rpc("submit_group_rsvp", {
        _token: token, _name: v.name, _email: v.email, _phone: v.phone, _status: v.status,
        _plus_ones: Math.min(Number(v.plus_ones), maxPlusOnes),
        _dietary_notes: v.dietary_notes, _bringing: v.bringing, _message: v.message,
      });
      if (error) throw new Error("generic");
      const r = data as { result?: string; token?: string } | null;
      if (r?.result !== "ok" || !r.token) throw new Error(r?.result ?? "generic");
      return r.token;
    },
    onSuccess: (personal) => {
      if (form.getValues("status") !== "no") fire();
      onDone(personal);
    },
  });
  const errKey = submit.error ? (ERROR_KEYS[submit.error.message] ?? "errors.save") : null;
  return (
    <section aria-labelledby="group-rsvp-title" className="rounded-2xl border border-border bg-card/60 p-5">
      <h2 id="group-rsvp-title" className="text-xl text-ivory">{t("rsvp.title")}</h2>
      <p className="mt-1 text-sm text-muted-foreground">{t("groupInvite.formIntro")}</p>
      <form onSubmit={form.handleSubmit((v) => submit.mutate(v))} noValidate className="mt-4 space-y-4">
        <TextField form={form} name="name" label={t("groupInvite.name")} autoComplete="name" />
        <ChoiceField form={form} name="status" label={t("rsvp.question")} options={RSVP_STATUSES.map((s) => ({ value: s, label: t(`rsvp.${s}`) }))} />
        {status !== "no" && maxPlusOnes > 0 && (
          <TextField form={form} name="plus_ones" inputMode="numeric" label={t("rsvp.plusOnes")} hint={t("rsvp.plusOnesHint", { count: maxPlusOnes })} />
        )}
        <TextField form={form} name="email" type="email" inputMode="email" autoComplete="email" label={t("guests.email")} hint={t("form.optional")} />
        <TextField form={form} name="phone" type="tel" inputMode="tel" autoComplete="tel" label={t("guests.phone")} hint={t("form.optional")} />
        {status !== "no" && <TextField form={form} name="dietary_notes" label={t("rsvp.dietary")} hint={t("form.optional")} />}
        {status !== "no" && <TextField form={form} name="bringing" label={t("rsvp.bringing")} hint={t("form.optional")} />}
        <TextAreaField form={form} name="message" label={t("rsvp.message")} hint={t("form.optional")} rows={3} />
        <p className="text-xs text-muted-foreground">{t("groupInvite.privacy")}</p>
        {errKey && <p role="alert" className="text-sm text-[hsl(0_85%_75%)]">{t(errKey)}</p>}
        <Button type="submit" size="lg" className="w-full" disabled={submit.isPending}>{submit.isPending && <Loader2 className="animate-spin" aria-hidden />} {t("rsvp.submit")}</Button>
      </form>
    </section>
  );
}
