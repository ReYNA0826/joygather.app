import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { CalendarPlus, Loader2, MapPin, Navigation, Shirt, Sparkles, Video } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { MagicEnvelope } from "@/design-system/components/MagicEnvelope";
import { Countdown } from "@/design-system/components/Countdown";
import { useConfetti } from "@/design-system/effects/confetti";
import { formatInZone } from "@/lib/datetime";
import { buildIcs, downloadIcs, mapsUrl } from "@/lib/ics";
import { rsvpSchema, RSVP_STATUSES, type RsvpForm } from "@/features/celebrations/schema";
import { GiftReveal } from "@/design-system/3d/GiftReveal";
import { normalizeDesign, templateNeedsOpening, type InvitationDesign } from "@/features/invitations/design";
import { InvitationCard } from "@/features/invitations/InvitationCard";
import { SaveInvitation } from "@/features/my-invitations/SaveInvitation";
import { ChoiceField, TextAreaField, TextField } from "@/features/celebrations/fields";

export interface InvitationData {
  celebration: {
    title: string; celebration_type: string; starts_at: string; timezone: string; location_kind: string;
    location_text: string | null; location_url: string | null; description: string | null; cover_path: string | null;
    dress_code: string | null; agenda: { starts_at: string | null; title: string; description: string | null }[];
  };
  design: unknown;
  guest: { name: string; plus_ones_allowed: number };
  response: { status: string; plus_ones: number; dietary_notes: string | null; bringing: string | null; message: string | null; responded_at: string | null } | null;
}

const invitationQuery = (token: string) => ({
  queryKey: ["invitation", token],
  queryFn: async () => {
    const { data, error } = await supabase.rpc("get_invitation_by_token", { _token: token });
    if (error) throw new Error(error.message);
    return (data as unknown as InvitationData | null) ?? null;
  },
  retry: false,
});

export function InvitePage({ token }: { token: string }) {
  const { t } = useTranslation("celebrations");
  const q = useQuery(invitationQuery(token));
  if (q.isPending) return <main className="flex min-h-[60vh] items-center justify-center"><Loader2 className="size-6 animate-spin text-champagne" aria-label={t("common.loading")} /></main>;
  if (q.isError || !q.data)
    return (
      <main className="mx-auto max-w-md px-4 py-20 text-center">
        <h1 className="text-3xl text-ivory">{t("invite.invalidTitle")}</h1>
        <p className="mt-3 text-muted-foreground">{t("invite.invalidBody")}</p>
        <Button asChild variant="outline" className="mt-8"><Link to="/">{t("invite.home")}</Link></Button>
      </main>
    );
  return <Invitation token={token} inv={q.data} />;
}

function Invitation({ token, inv }: { token: string; inv: InvitationData }) {
  const { t } = useTranslation("celebrations");
  const c = inv.celebration;
  const [opened, setOpened] = useState(() => { const tpl = inv.design ? normalizeDesign(inv.design).template : null; return tpl !== null && !templateNeedsOpening(tpl); });

  return (
    <main className="surface-night relative overflow-hidden px-4 pb-20 pt-10">
      <div className="mx-auto max-w-xl">
        {inv.design != null && <h1 className="sr-only">{c.title}</h1>}
        {inv.design != null ? (
          <DesignedIntro design={normalizeDesign(inv.design)} inv={inv} opened={opened} onOpen={() => setOpened(true)} />
        ) : (
          <>
          <p className="text-center text-xs font-semibold uppercase tracking-[0.22em] text-champagne">{t("invite.eyebrow", { name: inv.guest.name })}</p>
          <h1 className="mt-3 text-center text-3xl text-ivory sm:text-5xl">{c.title}</h1>
          <MagicEnvelope className="mt-6" label={t("invite.open")} onOpen={() => setOpened(true)} sealInitial={inv.guest.name.charAt(0).toUpperCase() || "J"}>
            <div className="flex h-full flex-col items-center justify-center text-center">
              <p className="font-display text-lg leading-tight sm:text-xl">{t("invite.letterHello", { name: inv.guest.name })}</p>
              <p className="mt-2 text-xs sm:text-sm">{t("invite.letterBody")}</p>
            </div>
          </MagicEnvelope>
          {!opened && (
            <p className="mt-4 text-center text-sm text-muted-foreground">
              {t("invite.tapSeal")} · <button type="button" onClick={() => setOpened(true)} className="text-champagne underline underline-offset-4">{t("invite.skip")}</button>
            </p>
          )}
          </>
        )}
        {opened && (
          <div className="mt-10 space-y-6">
            <InvitationDetails c={c} />
            <Rsvp token={token} inv={inv} />
            <SaveInvitation token={token} />
          </div>
        )}
      </div>
    </main>
  );
}

/** Date, place, calendar, directions and agenda — shared by personal and group invitations. */
export function InvitationDetails({ c }: { c: InvitationData["celebration"] }) {
  const { t, i18n } = useTranslation("celebrations");
  const virtual = c.location_kind === "virtual";
  const when = formatInZone(c.starts_at, c.timezone, i18n.language);
  const upcoming = new Date(c.starts_at).getTime() > Date.now();
  const addToCalendar = () => {
    const ics = buildIcs({
      uid: `${c.starts_at}-${c.title}`.replace(/[^a-zA-Z0-9]/g, ""),
      title: c.title, start: new Date(c.starts_at),
      location: virtual ? c.location_url : c.location_text,
      description: c.description, url: virtual ? c.location_url : null,
    });
    downloadIcs(`${c.title.replace(/[^\p{L}\p{N}]+/gu, "-").slice(0, 40) || "celebracion"}.ics`, ics);
  };
  return (
    <>
      <section className="rounded-2xl border border-border bg-card/60 p-5 backdrop-blur-sm">
        <p className="text-lg text-ivory first-letter:uppercase">{when}</p>
        <p className="text-xs text-muted-foreground">{t("invite.timezone", { tz: c.timezone.replace(/_/g, " ") })}</p>
        {upcoming && <Countdown target={new Date(c.starts_at)} className="mt-4" />}
        <div className="mt-5 grid gap-2 text-sm text-ivory/85">
          {(c.location_text || c.location_url) && (
            <p className="flex min-w-0 items-start gap-2">
              {virtual ? <Video className="mt-0.5 size-4 shrink-0 text-champagne" aria-hidden /> : <MapPin className="mt-0.5 size-4 shrink-0 text-champagne" aria-hidden />}
              <span className="min-w-0 break-words">{c.location_text || t("invite.online")}</span>
            </p>
          )}
          {c.dress_code && <p className="flex items-start gap-2"><Shirt className="mt-0.5 size-4 shrink-0 text-champagne" aria-hidden /> {t("invite.dressCode")}: {c.dress_code}</p>}
        </div>
        {c.description && <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">{c.description}</p>}
        <div className="mt-5 grid gap-2 sm:grid-cols-2">
          <Button variant="outline" onClick={addToCalendar}><CalendarPlus aria-hidden /> {t("invite.addCalendar")}</Button>
          {virtual && c.location_url ? (
            <Button asChild variant="outline"><a href={c.location_url} target="_blank" rel="noopener noreferrer"><Video aria-hidden /> {t("invite.join")}</a></Button>
          ) : c.location_text ? (
            <Button asChild variant="outline"><a href={mapsUrl(c.location_text)} target="_blank" rel="noopener noreferrer"><Navigation aria-hidden /> {t("invite.directions")}</a></Button>
          ) : null}
        </div>
      </section>

      {c.agenda.length > 0 && (
        <section aria-labelledby="inv-agenda" className="rounded-2xl border border-border bg-card/60 p-5">
          <h2 id="inv-agenda" className="text-xl text-ivory">{t("detail.tabs.agenda")}</h2>
          <ol className="mt-3 space-y-3">
            {c.agenda.map((a, i) => (
              <li key={i} className="grid grid-cols-[4.5rem_minmax(0,1fr)] gap-3">
                <span className="text-sm font-semibold text-champagne">{a.starts_at ? formatInZone(a.starts_at, c.timezone, i18n.language, { timeStyle: "short" }) : "—"}</span>
                <div className="min-w-0"><p className="break-words text-ivory">{a.title}</p>{a.description && <p className="break-words text-sm text-muted-foreground">{a.description}</p>}</div>
              </li>
            ))}
          </ol>
        </section>
      )}
    </>
  );
}

function Rsvp({ token, inv }: { token: string; inv: InvitationData }) {
  const { t } = useTranslation("celebrations");
  const qc = useQueryClient();
  const fire = useConfetti();
  const r = inv.response;
  const answered = r && r.status !== "pending";
  const [done, setDone] = useState(false);
  const form = useForm<RsvpForm>({
    resolver: zodResolver(rsvpSchema),
    defaultValues: {
      status: (answered ? r.status : "yes") as RsvpForm["status"], plus_ones: String(r?.plus_ones ?? 0),
      dietary_notes: r?.dietary_notes ?? "", bringing: r?.bringing ?? "", message: r?.message ?? "",
    },
  });
  const status = form.watch("status");
  const submit = useMutation({
    mutationFn: async (v: RsvpForm) => {
      const { data, error } = await supabase.rpc("submit_rsvp", {
        _token: token, _status: v.status, _plus_ones: Math.min(Number(v.plus_ones), inv.guest.plus_ones_allowed),
        _dietary_notes: v.dietary_notes, _bringing: v.bringing, _message: v.message,
      });
      if (error) throw new Error("generic");
      if (data !== "ok") throw new Error(String(data));
    },
    onSuccess: () => {
      setDone(true);
      if (form.getValues("status") !== "no") fire();
      void qc.invalidateQueries({ queryKey: ["invitation", token] });
    },
  });

  if (done)
    return (
      <section className="glow-warm rounded-2xl border border-champagne/40 bg-card/70 p-6 text-center" role="status">
        <Sparkles className="mx-auto size-8 text-champagne" aria-hidden />
        <h2 className="mt-3 text-2xl text-ivory">{status === "no" ? t("invite.thanksNo") : t("invite.thanks")}</h2>
        <p className="mt-2 text-sm text-muted-foreground">{t("invite.thanksBody")}</p>
        <Button variant="ghost" className="mt-3" onClick={() => setDone(false)}>{t("invite.change")}</Button>
        <div className="mt-6 border-t border-border pt-5">
          <p className="text-sm text-ivory">{t("invite.ctaQuestion")}</p>
          <Button asChild variant="outline" className="mt-3"><Link to="/auth/signup">{t("invite.ctaButton")}</Link></Button>
        </div>
      </section>
    );

  const errKey = submit.error?.message;
  return (
    <section aria-labelledby="rsvp-title" className="rounded-2xl border border-border bg-card/60 p-5">
      <h2 id="rsvp-title" className="text-xl text-ivory">{t("rsvp.title")}</h2>
      {answered && <p className="mt-1 text-sm text-champagne">{t("rsvp.current", { status: t(`status.${r.status}`) })}</p>}
      <form onSubmit={form.handleSubmit((v) => submit.mutate(v))} noValidate className="mt-4 space-y-4">
        <ChoiceField form={form} name="status" label={t("rsvp.question")} options={RSVP_STATUSES.map((s) => ({ value: s, label: t(`rsvp.${s}`) }))} />
        {status !== "no" && inv.guest.plus_ones_allowed > 0 && (
          <TextField form={form} name="plus_ones" inputMode="numeric" label={t("rsvp.plusOnes")} hint={t("rsvp.plusOnesHint", { count: inv.guest.plus_ones_allowed })} />
        )}
        {status !== "no" && <TextField form={form} name="dietary_notes" label={t("rsvp.dietary")} hint={t("form.optional")} />}
        {status !== "no" && <TextField form={form} name="bringing" label={t("rsvp.bringing")} hint={t("form.optional")} />}
        <TextAreaField form={form} name="message" label={t("rsvp.message")} hint={t("form.optional")} rows={3} />
        {submit.isError && (
          <p role="alert" className="text-sm text-[hsl(0_85%_75%)]">
            {errKey === "rate_limited" ? t("rsvp.rateLimited") : errKey === "invalid" ? t("invite.invalidBody") : t("errors.save")}
          </p>
        )}
        <Button type="submit" size="lg" className="w-full" disabled={submit.isPending}>{submit.isPending && <Loader2 className="animate-spin" aria-hidden />} {t("rsvp.submit")}</Button>
      </form>
    </section>
  );
}

/** Host-published design: envelope or gift opens first, ticket and luxury cards show straight away. */
function DesignedIntro({ design, inv, opened, onOpen }: { design: InvitationDesign; inv: InvitationData; opened: boolean; onOpen: () => void }) {
  const { t } = useTranslation("celebrations");
  const { t: ts } = useTranslation("studio");
  const name = inv.guest.name;
  const card = <InvitationCard design={design} data={inv.celebration} guestName={name} className="mt-6" />;
  if (design.template === "magic_envelope" && !opened)
    return (
      <>
        <MagicEnvelope className="mt-6" label={t("invite.open")} onOpen={onOpen} sealInitial={name.charAt(0).toUpperCase() || "J"}>
          <div className="flex h-full flex-col items-center justify-center text-center">
            <p className="font-display text-lg leading-tight sm:text-xl">{t("invite.letterHello", { name })}</p>
          </div>
        </MagicEnvelope>
        <p className="mt-4 text-center text-sm text-muted-foreground">
          {t("invite.tapSeal")} · <button type="button" onClick={onOpen} className="text-champagne underline underline-offset-4">{t("invite.skip")}</button>
        </p>
      </>
    );
  if (design.template === "gift_box" && !opened)
    return (
      <section aria-labelledby="welcome-title" className="mt-6 flex flex-col items-center">
        <p id="welcome-title" className="text-center font-display text-2xl leading-tight text-ivory sm:text-4xl">
          {ts("welcome.greeting", { guest: name })} <span className="text-champagne">—</span> {inv.celebration.title}
        </p>
        <p className="mt-2 text-center text-sm text-muted-foreground">{ts("welcome.tap")}</p>
        {/* Names stay outside the iframe; the scene gets display settings only. */}
        <GiftReveal
          className="mt-6 w-full"
          labels={{ ariaLabel: ts("guest.openGift") }}
          fallbackContent={<span className="font-display text-xl text-champagne">✦</span>}
          onOpen={() => window.setTimeout(onOpen, 600)}
        />
        <Button type="button" variant="ghost" onClick={onOpen} className="mt-4 min-h-11 text-champagne underline underline-offset-4">{ts("welcome.skip")}</Button>
      </section>
    );
  return card;
}
