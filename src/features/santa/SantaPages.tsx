import { useState, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link, useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { ArrowLeft, Ban, Check, Copy, Gift, Loader2, Lock, MessageCircle, MessageSquare, Plus, Send, ShieldCheck, Shuffle, Trash2, UserMinus, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { useLocalizedMeta } from "@/app/language";
import { useAppUser } from "@/features/app/use-app-user";
import { celebrationsQuery } from "@/features/celebrations/api";
import { SelectField, TextField, controlCls } from "@/features/celebrations/fields";
import { LoadFeedback, WriteFeedback } from "@/features/celebrations/RequestFeedback";
import { groupFormValues } from "./group-form";
import { Confirm } from "@/features/celebrations/Confirm";
import { GiftReveal } from "@/design-system/3d/GiftReveal";
import { useConfetti } from "@/design-system/effects/confetti";
import { browserTimeZone, formatInZone, listTimeZones, utcToZoned } from "@/lib/datetime";
import { guestJoinUrl, guestUrl } from "./guest-links";
import { SharePanel } from "@/features/sharing/SharePanel";
import { JoinGuide } from "@/features/sharing/JoinGuide";
import { composeLines, smsHref, whatsappHref, withLink } from "@/features/sharing/links";
import { cn } from "@/lib/utils";
import { SantaMessages, SantaModerationQueue } from "./Messages.tsx"; // explicit extension: messages.ts sits beside it and macOS ignores case
import {
  exclusionsQuery, groupQuery, groupsQuery, guestLinksQuery, markSeen, myAssignmentQuery, participantsQuery, seenQuery, summaryQuery, wishlistQuery,
  useAddExclusion, useAddWish, useCheckDraw, useCreateGroup, useDeleteGroup, useDeleteWish, useJoin, useRemoveExclusion,
  useRemoveParticipant, useRunDraw, useUpdateGroup, useReopenGroup, type Group, type Participant,
} from "./api";
import { groupSchema, wishSchema, JOIN_ERRORS, type DrawResult, type GroupForm, type WishForm } from "./schema";

const errCls = "text-sm text-[hsl(0_85%_75%)]";
const card = "rounded-2xl border border-border bg-card/50 p-5";

function money(g: Pick<Group, "budget_min" | "budget_max" | "currency"> & { budget_max_note?: string | null }, lang: string) {
  const f = (n: number) => new Intl.NumberFormat(lang, { style: "currency", currency: g.currency, maximumFractionDigits: 2 }).format(n);
  if (g.budget_max_note) return g.budget_min != null ? `${f(g.budget_min)} – ${g.budget_max_note}` : g.budget_max_note;
  if (g.budget_min != null && g.budget_max != null) return `${f(g.budget_min)} – ${f(g.budget_max)}`;
  if (g.budget_max != null) return `≤ ${f(g.budget_max)}`;
  if (g.budget_min != null) return `≥ ${f(g.budget_min)}`;
  return null;
}

export function GroupFacts({ g }: { g: Pick<Group, "budget_min" | "budget_max" | "currency" | "exchange_at" | "signup_deadline" | "timezone"> & { budget_max_note?: string | null } }) {
  const { t, i18n } = useTranslation("santa");
  const budget = money(g, i18n.language);
  const fmt = (iso: string) => formatInZone(iso, g.timezone, i18n.language, { dateStyle: "medium", timeStyle: "short" });
  return (
    <dl className="grid gap-2 text-sm sm:grid-cols-3">
      <div><dt className="text-muted-foreground">{t("facts.budget")}</dt><dd className="text-ivory">{budget ?? t("facts.none")}</dd></div>
      <div><dt className="text-muted-foreground">{t("facts.exchange")}</dt><dd className="text-ivory">{g.exchange_at ? fmt(g.exchange_at) : t("facts.none")}</dd></div>
      <div><dt className="text-muted-foreground">{t("facts.deadline")}</dt><dd className="text-ivory">{g.signup_deadline ? fmt(g.signup_deadline) : t("facts.none")}</dd></div>
    </dl>
  );
}

/* ---------------- List + create ---------------- */
export function SantaListPage() {
  const { t } = useTranslation("santa");
  useLocalizedMeta(`${t("title")} · JoyGather`, t("intro"));
  const { user } = useAppUser();
  const groups = useQuery(groupsQuery());
  const [creating, setCreating] = useState(false);
  const list = groups.data ?? [];
  return (
    <div className="space-y-6">
      <header className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
        <div className="min-w-0">
          <h1 className="text-3xl text-ivory sm:text-4xl">{t("title")}</h1>
          <p className="mt-2 text-muted-foreground">{t("intro")}</p>
        </div>
        {!creating && <Button onClick={() => setCreating(true)} className="shrink-0"><Plus aria-hidden /> {t("create.open")}</Button>}
      </header>
      <JoinGuide />
      <SantaModerationQueue />
      {creating && <CreateGroup ownerId={user.id} onCancel={() => setCreating(false)} />}
      {groups.isPending ? <p role="status" className="text-muted-foreground">{t("loading")}</p>
        : groups.isError ? <p role="alert" className={errCls}>{t("errors.load")}</p>
        : list.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border p-8 text-center">
            <Gift className="mx-auto size-8 text-champagne" aria-hidden />
            <p className="mt-3 text-ivory">{t("empty.title")}</p>
            <p className="mt-1 text-sm text-muted-foreground">{t("empty.body")}</p>
          </div>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2">
            {list.map((g) => (
              <li key={g.id}>
                <Link to="/app/secret-santa/$id" params={{ id: g.id }} className={cn(card, "block transition-colors hover:border-champagne/50")}>
                  <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                    <p className="truncate font-display text-xl text-ivory">{g.name}</p>
                    <span className="shrink-0 rounded-full border border-champagne/50 px-2.5 py-0.5 text-xs text-champagne">{t(`status.${g.status}`)}</span>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">{g.owner_id === user.id ? t("role.organizer") : t("role.participant")}</p>
                </Link>
              </li>
            ))}
          </ul>
        )}
    </div>
  );
}

function CreateGroup({ ownerId, onCancel, group }: { ownerId: string; onCancel: () => void; group?: Group }) {
  const { t } = useTranslation("santa");
  const navigate = useNavigate();
  const create = useCreateGroup(ownerId);
  const update = useUpdateGroup(group?.id ?? "");
  const mutation = group ? update : create;
  const celebrations = useQuery(celebrationsQuery());
  const tz = browserTimeZone();
  const form = useForm<GroupForm>({
    resolver: zodResolver(groupSchema),
    defaultValues: group ? groupFormValues(group) : { name: "", celebration_id: "", budget_min: "", budget_max: "", currency: "USD", exchange_date: "", exchange_time: "", deadline_date: "", deadline_time: "", timezone: tz },
  });
  const submit = form.handleSubmit((v) => {
    if (group) update.mutate(v, { onSuccess: onCancel });
    else create.mutate(v, { onSuccess: (r) => { if (r) void navigate({ to: "/app/secret-santa/$id", params: { id: r.id } }); } });
  });
  return (
    <form onSubmit={(e) => void submit(e)} noValidate className={cn(card, "space-y-4")}>
      <h2 className="text-xl text-ivory">{t(group ? "edit.title" : "create.title")}</h2>
      {group?.status === "drawn" && <p className="text-sm text-muted-foreground">{t("edit.drawnNote")}</p>}
      <LoadFeedback pending={celebrations.isPending} error={celebrations.isError} retry={() => void celebrations.refetch()} />
      <TextField form={form} name="name" label={t("create.name")} autoComplete="off" />
      <SelectField form={form} name="celebration_id" label={t("create.celebration")} hint={t("create.optional")}
        options={[{ value: "", label: t("create.noCelebration") }, ...(celebrations.data ?? (group?.celebration_id ? [{ id: group.celebration_id, title: t("edit.linkedCelebration") }] : [])).map((c) => ({ value: c.id, label: c.title }))]} />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <TextField form={form} name="budget_min" inputMode="decimal" label={t("create.budgetMin")} />
        <TextField form={form} name="budget_max" label={t("create.budgetMax")} hint={t("create.budgetMaxHint")} autoComplete="off" />
        <SelectField form={form} name="currency" label={t("create.currency")} options={["USD", "EUR", "MXN", "COP", "ARS", "GBP"].map((c) => ({ value: c, label: c }))} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <TextField form={form} name="exchange_date" type="date" label={t("create.exchangeDate")} />
        <TextField form={form} name="exchange_time" type="time" label={t("create.exchangeTime")} />
        <TextField form={form} name="deadline_date" type="date" label={t("create.deadlineDate")} />
        <TextField form={form} name="deadline_time" type="time" label={t("create.deadlineTime")} />
      </div>
      <SelectField form={form} name="timezone" label={t("create.timezone")} options={listTimeZones(tz).map((z) => ({ value: z, label: z.replace(/_/g, " ") }))} />
      {mutation.isError && <p role="alert" className={errCls}>{t("errors.save")}</p>}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={mutation.isPending}>{mutation.isPending && <Loader2 className="animate-spin" aria-hidden />} {t(mutation.isError ? "edit.retry" : group ? "edit.save" : "create.submit")}</Button>
        <Button type="button" variant="ghost" onClick={onCancel}>{t("cancel")}</Button>
      </div>
    </form>
  );
}

/* ---------------- Group ---------------- */
export function SantaGroupPage({ id }: { id: string }) {
  const { t } = useTranslation("santa");
  const { user } = useAppUser();
  const group = useQuery(groupQuery(id));
  const participants = useQuery(participantsQuery(id));
  useLocalizedMeta(`${group.data?.name ?? t("title")} · JoyGather`, t("intro"));
  if (group.isPending) return <p role="status" className="text-muted-foreground">{t("loading")}</p>;
  if (group.isError || !group.data)
    return (
      <div className="space-y-4">
        <h1 className="text-2xl text-ivory">{t("notFound")}</h1>
        <Link to="/app/secret-santa" className="text-champagne underline">{t("title")}</Link>
      </div>
    );
  const g = group.data;
  const list = participants.data ?? [];
  const me = list.find((p) => p.user_id === user.id) ?? null;
  const organizer = g.owner_id === user.id;
  return (
    <div className="space-y-6">
      <Link to="/app/secret-santa" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-ivory"><ArrowLeft className="size-4" aria-hidden /> {t("title")}</Link>
      <header className="space-y-3">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-champagne">{t(`status.${g.status}`)} · {organizer ? t("role.organizer") : t("role.participant")}</p>
        <h1 className="break-words text-3xl text-ivory sm:text-4xl">{g.name}</h1>
        <GroupFacts g={g} />
      </header>
      {me && g.status === "drawn" && <Reveal groupId={g.id} />}
      {me && g.status === "drawn" && <SantaMessages groupId={g.id} />}
      {me && g.status === "open" && <p className={cn(card, "text-sm text-ivory/85")}>{t("waiting")}</p>}
      {organizer && <OrganizerPanel g={g} participants={list} meJoined={Boolean(me)} />}
      {!organizer && (
        <section className={card}>
          <h2 className="text-lg text-ivory">{t("participants.title", { count: list.length })}</h2>
          <ul className="mt-3 flex flex-wrap gap-2">{list.map((p) => <li key={p.id} className="rounded-full border border-border px-3 py-1 text-sm text-ivory/85">{p.display_name}</li>)}</ul>
        </section>
      )}
      {me && <MyWishlist participant={me} />}
      {me && !organizer && g.status === "open" && <LeaveGroup groupId={g.id} participantId={me.id} />}
    </div>
  );
}

function LeaveGroup({ groupId, participantId }: { groupId: string; participantId: string }) {
  const { t } = useTranslation("santa");
  const navigate = useNavigate();
  const remove = useRemoveParticipant(groupId);
  return (
    <Confirm title={t("leave.title")} body={t("leave.body")} action={t("leave.action")}
      onConfirm={() => remove.mutate(participantId, { onSuccess: () => void navigate({ to: "/app/secret-santa" }) })}
      trigger={<Button variant="ghost"><UserMinus aria-hidden /> {t("leave.action")}</Button>} />
  );
}

function OrganizerPanel({ g, participants, meJoined }: { g: Group; participants: Participant[]; meJoined: boolean }) {
  const { t, i18n } = useTranslation("santa");
  const navigate = useNavigate();
  const remove = useRemoveParticipant(g.id);
  const del = useDeleteGroup(g.id);
  const summary = useQuery({ ...summaryQuery(g.id), enabled: g.status === "drawn" });
  const joinUrl = guestJoinUrl(g.join_code);
  const guestLinks = useQuery({ ...guestLinksQuery(g.id) });
  const open = g.status === "open";
  const seen = useQuery({ ...seenQuery(g.id), enabled: !open, refetchInterval: 30_000 });
  const [editing, setEditing] = useState(false);
  const [sendFor, setSendFor] = useState<string | null>(null);
  const groupUrl = joinUrl;
  const fmt = (iso: string) => formatInZone(iso, g.timezone, i18n.language, { dateStyle: "medium", timeStyle: "short" });
  const budget = money(g, i18n.language);
  // Public group facts only — never participants, assignments or wishlists.
  const inviteMessage = composeLines([
    t("share.intro", { name: g.name }),
    budget && t("share.budget", { value: budget }),
    g.exchange_at && t("share.exchange", { value: fmt(g.exchange_at) }),
    g.signup_deadline && t("share.deadline", { value: fmt(g.signup_deadline) }),
    t("share.cta"),
  ]);

  return (
    <>
      {editing ? <CreateGroup key={g.id} ownerId={g.owner_id} group={g} onCancel={() => setEditing(false)} /> : <Button variant="outline" onClick={() => setEditing(true)}>{t("edit.open")}</Button>}
      {open ? (
        <section className={cn(card, "space-y-3")}>
          <h2 className="text-lg text-ivory">{t("invite.title")}</h2>
          <p className="text-sm text-muted-foreground">{t("invite.body")}</p>
          <Input readOnly value={joinUrl} aria-label={t("invite.label")} onFocus={(e) => e.currentTarget.select()} />
          {!meJoined && <Button variant="outline" asChild><Link to="/app/secret-santa/join/$code" params={{ code: g.join_code }}>{t("invite.joinMyself")}</Link></Button>}
          <SharePanel title={t("share.title")} url={joinUrl} message={inviteMessage} subject={t("share.subject", { name: g.name })} qr qrFileName={`joygather-secret-santa-${g.name.replace(/[^\p{L}\p{N}]+/gu, "-").slice(0, 40)}.png`} />
        </section>
      ) : (
        <section className={cn(card, "space-y-2 border-champagne/40")}>
          <h2 className="flex items-center gap-2 text-lg text-ivory"><ShieldCheck className="size-5 text-champagne" aria-hidden /> {t("drawn.title")}</h2>
          {summary.data && <p className="text-sm text-ivory/85">{t("drawn.summary", { participants: summary.data.participants, assigned: summary.data.assigned })}</p>}
          <p className="flex items-start gap-2 text-sm text-muted-foreground"><Lock className="mt-0.5 size-4 shrink-0" aria-hidden /> {t("drawn.private")}</p>
          <div className="space-y-2 border-t border-border pt-3">
            <h3 className="text-base text-ivory">{t("share.drawnTitle")}</h3>
            <p className="text-xs text-muted-foreground">{t("share.drawnBody")}</p>
            <SharePanel url={groupUrl} message={t("share.drawnMessage", { name: g.name })} subject={t("share.drawnSubject", { name: g.name })} qr qrFileName="joygather-secret-santa.png" />
          </div>
        </section>
      )}

      <section className={card}>
        <h2 className="text-lg text-ivory">{t("participants.title", { count: participants.length })}</h2>
        {!open && seen.data && participants.length > 0 && <p className="mt-1 text-sm text-muted-foreground" aria-live="polite">{t("seen.summary", { seen: participants.filter((p) => seen.data[p.id]).length, total: participants.length })}</p>}
        {participants.length === 0 ? <p className="mt-2 text-sm text-muted-foreground">{t("participants.empty")}</p> : (
          <ul className="mt-3 space-y-2">
            {participants.map((p) => { const guestToken = guestLinks.data?.[p.id]; const seenAt = seen.data?.[p.id]; return (
              <li key={p.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-xl border border-border bg-background/40 px-3 py-2">
                <span className="min-w-0">
                  <span className="block truncate text-ivory">{p.display_name}{guestToken && <span className="ml-2 text-xs text-muted-foreground">{t("guest.noAccountTag")}</span>}</span>
                  {!open && seen.data && (seenAt
                    ? <span className="block text-xs text-champagne">{t("seen.yes", { when: fmt(seenAt) })}</span>
                    : <span className="block text-xs text-muted-foreground">{t("seen.no")}</span>)}
                </span>
                <span className="flex items-center gap-1">
                {guestToken && (
                  <Button size="sm" variant="ghost" aria-expanded={sendFor === p.id} aria-label={`${t("guest.sendLink")} ${p.display_name}`} onClick={() => setSendFor(sendFor === p.id ? null : p.id)}>
                    <Send aria-hidden /> {t("guest.send")}
                  </Button>
                )}
                {open && (
                  <Confirm title={t("participants.removeTitle")} body={t("participants.removeBody", { name: p.display_name })} action={t("participants.remove")} onConfirm={() => remove.mutate(p.id)}
                    trigger={<Button size="sm" variant="ghost" aria-label={`${t("participants.remove")} ${p.display_name}`}><Trash2 aria-hidden /></Button>} />
                )}
                </span>
                {guestToken && sendFor === p.id && <GuestLinkSender url={guestUrl(guestToken)} name={p.display_name} groupName={g.name} />}
              </li>
            ); })}
          </ul>
        )}
        {remove.isError && <p role="alert" className={cn(errCls, "mt-2")}>{t("errors.save")}</p>}
      </section>

      {open && <Exclusions groupId={g.id} participants={participants} />}
      {open && <DrawPanel groupId={g.id} count={participants.length} />}

      {!open && <ReopenPanel groupId={g.id} />}

      <Confirm title={t("delete.title")} body={t("delete.body")} action={t("delete.action")}
        onConfirm={() => del.mutate(undefined, { onSuccess: () => void navigate({ to: "/app/secret-santa" }) })}
        trigger={<Button variant="ghost" className="text-ivory/70"><Trash2 aria-hidden /> {t("delete.action")}</Button>} />
    </>
  );
}

/** One guest's private link, sent with a message that names its owner so links don't get crossed. */
function GuestLinkSender({ url, name, groupName }: { url: string; name: string; groupName: string }) {
  const { t } = useTranslation("santa");
  const { t: tc } = useTranslation("common");
  const [copied, setCopied] = useState(false);
  const message = t("guest.sendMessage", { name, group: groupName });
  const content = { url, message, subject: t("guest.sendSubject", { name, group: groupName }) };
  const copy = async () => {
    const text = withLink(message, url);
    try { await navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 2500); } catch { window.prompt(t("guest.copyMessage"), text); }
  };
  const link = "inline-flex min-h-11 items-center justify-center gap-2 rounded-md border border-border bg-background/40 px-3 text-sm text-ivory transition-colors hover:border-champagne/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-champagne";
  return (
    <div className="col-span-2 space-y-3 border-t border-border pt-3" role="group" aria-label={`${t("guest.sendLink")} ${name}`}>
      <p className="text-sm text-ivory">{t("guest.sendTitle", { name })}</p>
      <p className="whitespace-pre-line break-words rounded-lg border border-border bg-background/40 p-3 text-xs text-ivory/85">{withLink(message, url)}</p>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        <a className={link} href={whatsappHref(content)} target="_blank" rel="noopener noreferrer"><MessageCircle className="size-4" aria-hidden /> {tc("share.whatsapp")}</a>
        <a className={link} href={smsHref(content)}><MessageSquare className="size-4" aria-hidden /> {tc("share.sms")}</a>
        <Button type="button" className="col-span-2 min-h-11 sm:col-span-1" onClick={() => void copy()}>{copied ? <Check aria-hidden /> : <Copy aria-hidden />} {t(copied ? "guest.copied" : "guest.copyMessage")}</Button>
      </div>
      <p className="text-xs text-muted-foreground">{t("guest.sendHint", { name })}</p>
      <p className="sr-only" aria-live="polite">{copied ? t("guest.copied") : ""}</p>
    </div>
  );
}

function Exclusions({ groupId, participants }: { groupId: string; participants: Participant[] }) {
  const { t } = useTranslation("santa");
  const ex = useQuery(exclusionsQuery(groupId));
  const add = useAddExclusion(groupId);
  const del = useRemoveExclusion(groupId);
  const [a, setA] = useState("");
  const [b, setB] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const name = (id: string) => participants.find((p) => p.id === id)?.display_name ?? "?";
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!a || !b || a === b) return setErr(t("exclusions.pick"));
    setErr(null);
    add.mutate({ a, b }, { onSuccess: () => { setA(""); setB(""); }, onError: () => setErr(t("exclusions.duplicate")) });
  };
  return (
    <section className={cn(card, "space-y-3")}>
      <h2 className="text-lg text-ivory">{t("exclusions.title")}</h2>
      <p className="text-sm text-muted-foreground">{t("exclusions.body")}</p>
      {(ex.data ?? []).length > 0 && (
        <ul className="space-y-2">
          {(ex.data ?? []).map((x) => (
            <li key={x.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-xl border border-border bg-background/40 px-3 py-2 text-sm">
              <span className="min-w-0 break-words text-ivory"><Ban className="mr-1.5 inline size-4 text-champagne" aria-hidden />{name(x.a_id)} ↔ {name(x.b_id)}</span>
              <Button size="sm" variant="ghost" onClick={() => del.mutate(x.id)} aria-label={`${t("exclusions.remove")} ${name(x.a_id)} ↔ ${name(x.b_id)}`}><Trash2 aria-hidden /></Button>
            </li>
          ))}
        </ul>
      )}
      {participants.length >= 2 ? (
        <form onSubmit={submit} className="grid gap-2 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <div className="space-y-1"><Label htmlFor="ex-a">{t("exclusions.person")}</Label>
            <select id="ex-a" value={a} onChange={(e) => setA(e.target.value)} className={cn(controlCls, "h-10")}>
              <option value="" className="bg-forest">—</option>{participants.map((p) => <option key={p.id} value={p.id} className="bg-forest">{p.display_name}</option>)}
            </select></div>
          <div className="space-y-1"><Label htmlFor="ex-b">{t("exclusions.cannotPair")}</Label>
            <select id="ex-b" value={b} onChange={(e) => setB(e.target.value)} className={cn(controlCls, "h-10")}>
              <option value="" className="bg-forest">—</option>{participants.filter((p) => p.id !== a).map((p) => <option key={p.id} value={p.id} className="bg-forest">{p.display_name}</option>)}
            </select></div>
          <Button type="submit" variant="outline" disabled={add.isPending}><Plus aria-hidden /> {t("exclusions.add")}</Button>
        </form>
      ) : <p className="text-sm text-muted-foreground">{t("exclusions.needTwo")}</p>}
      {err && <p role="alert" className={errCls}>{err}</p>}
    </section>
  );
}

function DrawPanel({ groupId, count }: { groupId: string; count: number }) {
  const { t } = useTranslation("santa");
  const checkDraw = useCheckDraw(groupId);
  const run = useRunDraw(groupId);
  const [result, setResult] = useState<DrawResult | null>(null);
  const tooFew = count < 3;
  return (
    <section className={cn(card, "glow-warm space-y-3 border-champagne/40")}>
      <h2 className="flex items-center gap-2 text-lg text-ivory"><Shuffle className="size-5 text-champagne" aria-hidden /> {t("draw.title")}</h2>
      <p className="text-sm text-muted-foreground">{t("draw.body")}</p>
      {tooFew && <p className="text-sm text-ivory/85">{t("draw.too_few")}</p>}
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" disabled={tooFew || checkDraw.isPending} onClick={() => checkDraw.mutate(undefined, { onSuccess: setResult })}>
          {checkDraw.isPending && <Loader2 className="animate-spin" aria-hidden />} {t("draw.check")}
        </Button>
        <Confirm title={t("draw.confirmTitle")} body={t("draw.confirmBody", { count })} action={t("draw.run")}
          onConfirm={() => run.mutate(undefined, { onSuccess: (r) => setResult(r as DrawResult) })}
          trigger={<Button disabled={tooFew || run.isPending}>{run.isPending && <Loader2 className="animate-spin" aria-hidden />} {t("draw.run")}</Button>} />
      </div>
      <div aria-live="polite">
        {result && <p role={result === "impossible" ? "alert" : undefined} className={cn("text-sm", result === "ok" ? "text-champagne" : "text-[hsl(0_85%_75%)]")}>{t(`draw.result.${result}`)}</p>}
        {(checkDraw.isError || run.isError) && <p role="alert" className={errCls}>{t("errors.save")}</p>}
      </div>
    </section>
  );
}

function Reveal({ groupId }: { groupId: string }) {
  const { t } = useTranslation("santa");
  const a = useQuery(myAssignmentQuery(groupId));
  const confetti = useConfetti();
  const [opened, setOpened] = useState(false);
  if (a.isPending) return <p role="status" className="text-muted-foreground">{t("loading")}</p>;
  if (a.isError || !a.data) return <p role="alert" className={errCls}>{t("errors.assignment")}</p>;
  const { receiverId, receiverName } = a.data;
  return (
    <section className={cn(card, "glow-warm border-champagne/40 text-center")} aria-labelledby="reveal-h">
      <h2 id="reveal-h" className="text-xl text-ivory">{t("reveal.title")}</h2>
      <p className="mt-1 text-sm text-muted-foreground">{opened ? t("reveal.secret") : t("reveal.tap")}</p>
      <GiftReveal className="mt-4" labels={{ ariaLabel: t("reveal.open") }}
        fallbackContent={<span className="font-display text-2xl text-champagne">{receiverName}</span>}
        onOpen={() => { setOpened(true); confetti(); markSeen(groupId); }} />
      {opened && (
        <div className="mt-6 text-left">
          <p className="text-center text-ivory" aria-live="polite">{t("reveal.youGive", { name: receiverName })}</p>
          <RecipientWishlist participantId={receiverId} name={receiverName} />
        </div>
      )}
    </section>
  );
}

function RecipientWishlist({ participantId, name }: { participantId: string; name: string }) {
  const { t } = useTranslation("santa");
  const w = useQuery(wishlistQuery(participantId));
  const items = w.data ?? [];
  return (
    <div className="mt-4 rounded-xl border border-border bg-background/40 p-4">
      <h3 className="text-base text-ivory">{t("wishlist.theirs", { name })}</h3>
      {w.isPending ? <p className="mt-2 text-sm text-muted-foreground">{t("loading")}</p>
        : w.isError ? <LoadFeedback pending={false} error retry={() => void w.refetch()} />
        : items.length === 0 ? <p className="mt-2 text-sm text-muted-foreground">{t("wishlist.theirsEmpty")}</p>
        : <WishList items={items} />}
    </div>
  );
}

export function WishList({ items, onDelete, deletePending = false }: { deletePending?: boolean; items: { id: string; title: string; url: string | null; note: string | null }[]; onDelete?: (id: string) => void }) {
  const { t } = useTranslation("santa");
  return (
    <ul className="mt-3 space-y-2">
      {items.map((i) => (
        <li key={i.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3 rounded-lg border border-border px-3 py-2">
          <div className="min-w-0">
            <p className="break-words text-ivory">{i.url ? <a href={i.url} target="_blank" rel="noopener noreferrer nofollow" className="underline underline-offset-4 hover:text-champagne">{i.title}</a> : i.title}</p>
            {i.note && <p className="break-words text-sm text-muted-foreground">{i.note}</p>}
          </div>
          {onDelete && <Button size="sm" variant="ghost" disabled={deletePending} onClick={() => onDelete(i.id)} aria-label={`${t("wishlist.remove")} ${i.title}`}><Trash2 aria-hidden /></Button>}
        </li>
      ))}
    </ul>
  );
}

function MyWishlist({ participant }: { participant: Participant }) {
  const { t } = useTranslation("santa");
  const w = useQuery(wishlistQuery(participant.id));
  const add = useAddWish(participant.id);
  const del = useDeleteWish(participant.id);
  const form = useForm<WishForm>({ resolver: zodResolver(wishSchema), defaultValues: { title: "", url: "", note: "" } });
  const submit = form.handleSubmit((v) => add.mutate(v, { onSuccess: () => form.reset() }));
  return (
    <section className={cn(card, "space-y-3")}>
      <h2 className="text-lg text-ivory">{t("wishlist.mine")}</h2>
      <p className="text-sm text-muted-foreground">{t("wishlist.mineBody")}</p>
      <LoadFeedback pending={w.isPending} error={w.isError} retry={() => void w.refetch()} />
      {!w.isPending && !w.isError && ((w.data ?? []).length > 0 ? <WishList items={w.data ?? []} deletePending={del.isPending} onDelete={(id) => del.mutate(id)} /> : <p className="text-sm text-muted-foreground">{t("wishlist.mineEmpty")}</p>)}
      <WriteFeedback error={del.isError} pending={del.isPending} operation="delete" retry={() => { if (del.variables) del.mutate(del.variables); }} />
      <form onSubmit={(e) => void submit(e)} noValidate className="space-y-3">
        <TextField form={form} name="title" label={t("wishlist.title")} autoComplete="off" />
        <TextField form={form} name="url" type="url" inputMode="url" label={t("wishlist.url")} hint={t("create.optional")} autoComplete="off" />
        <TextField form={form} name="note" label={t("wishlist.note")} hint={t("create.optional")} autoComplete="off" />
        {add.isError && <p role="alert" className={errCls}>{t("errors.save")}</p>}
        <Button type="submit" variant="outline" disabled={add.isPending}><Plus aria-hidden /> {t(add.isError ? "edit.retry" : "wishlist.add")}</Button>
      </form>
    </section>
  );
}

/* ---------------- Join ---------------- */
export function SantaJoinPage({ code }: { code: string }) {
  const { t } = useTranslation("santa");
  useLocalizedMeta(`${t("join.title")} · JoyGather`, t("intro"));
  const { profile } = useAppUser();
  const navigate = useNavigate();
  const join = useJoin();
  const info = useQuery({
    queryKey: ["santa-code", code],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("ss_group_by_code", { _code: code });
      if (error) throw new Error(error.message);
      return data as unknown as (Pick<Group, "id" | "name" | "status" | "signup_deadline" | "exchange_at" | "timezone" | "budget_min" | "budget_max" | "budget_max_note" | "currency"> & { joined: boolean }) | null;
    },
    retry: false,
  });
  const [name, setName] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const value = name ?? profile.data?.display_name ?? "";
  if (info.isPending) return <p role="status" className="text-muted-foreground">{t("loading")}</p>;
  if (info.isError || !info.data)
    return <div className="space-y-3"><h1 className="text-2xl text-ivory">{t("join.invalid")}</h1><p className="text-muted-foreground">{t("join.invalidBody")}</p></div>;
  const g = info.data;
  if (g.joined) return (
    <div className="space-y-4"><h1 className="text-2xl text-ivory">{t("join.already", { name: g.name })}</h1>
      <Button asChild><Link to="/app/secret-santa/$id" params={{ id: g.id }}>{t("join.openGroup")}</Link></Button></div>
  );
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const n = value.trim();
    if (!n) return setErr(t("join.errors.name"));
    if (n.length > 60) return setErr(t("errors.tooLong"));
    setErr(null);
    join.mutate({ code, name: n }, {
      onSuccess: (r) => {
        if ((JOIN_ERRORS as readonly string[]).includes(r)) return setErr(t(`join.errors.${r}`));
        void navigate({ to: "/app/secret-santa/$id", params: { id: r } });
      },
    });
  };
  return (
    <div className="mx-auto max-w-lg space-y-6">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-champagne">{t("join.eyebrow")}</p>
        <h1 className="mt-1 break-words text-3xl text-ivory">{g.name}</h1>
      </header>
      <section className={card}><GroupFacts g={g} /></section>
      {g.status !== "open" ? <p role="alert" className={errCls}>{t("join.errors.drawn")}</p> : (
        <form onSubmit={submit} className={cn(card, "space-y-3")}>
          <div className="space-y-1.5">
            <Label htmlFor="join-name">{t("join.name")}</Label>
            <Input id="join-name" value={value} maxLength={60} onChange={(e) => setName(e.target.value)} autoComplete="nickname" />
            <p className="text-xs text-muted-foreground">{t("join.nameHint")}</p>
          </div>
          {err && <p role="alert" className={errCls}>{err}</p>}
          {join.isError && <p role="alert" className={errCls}>{t("errors.save")}</p>}
          <Button type="submit" className="w-full" disabled={join.isPending}>{join.isPending ? <Loader2 className="animate-spin" aria-hidden /> : <Users aria-hidden />} {t("join.submit")}</Button>
        </form>
      )}
    </div>
  );
}

function toGroupForm(g: Group): GroupForm {
  const ex = g.exchange_at ? utcToZoned(g.exchange_at, g.timezone) : null;
  const dl = g.signup_deadline ? utcToZoned(g.signup_deadline, g.timezone) : null;
  return { name: g.name, celebration_id: g.celebration_id ?? "", budget_min: g.budget_min != null ? String(g.budget_min) : "", budget_max: g.budget_max_note ?? (g.budget_max != null ? String(g.budget_max) : ""),
    currency: g.currency, exchange_date: ex?.date ?? "", exchange_time: ex?.time ?? "", deadline_date: dl?.date ?? "", deadline_time: dl?.time ?? "", timezone: g.timezone };
}

function EditGroup({ g }: { g: Group }) {
  const { t } = useTranslation("santa");
  const [open, setOpen] = useState(false);
  const update = useUpdateGroup(g.id);
  const celebrations = useQuery(celebrationsQuery());
  const form = useForm<GroupForm>({ resolver: zodResolver(groupSchema), values: toGroupForm(g) });
  const [saved, setSaved] = useState(false);
  const submit = form.handleSubmit((v) => { setSaved(false); update.mutate(v, { onSuccess: () => { setSaved(true); setOpen(false); } }); });
  if (!open) return (
    <div className="space-y-1">
      <Button variant="outline" className="bg-transparent" onClick={() => setOpen(true)}>{t("edit.open")}</Button>
      {saved && <p role="status" className="text-sm text-champagne">{t("edit.saved")}</p>}
    </div>
  );
  return (
    <form onSubmit={(e) => void submit(e)} noValidate className={cn(card, "space-y-4")}>
      <h2 className="text-xl text-ivory">{t("edit.title")}</h2>
      {g.status === "drawn" && <p className="text-sm text-muted-foreground">{t("edit.drawnNote")}</p>}
      <TextField form={form} name="name" label={t("create.name")} autoComplete="off" />
      <SelectField form={form} name="celebration_id" label={t("create.celebration")} hint={t("create.optional")}
        options={[{ value: "", label: t("create.noCelebration") }, ...(celebrations.data ?? []).map((c) => ({ value: c.id, label: c.title }))]} />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <TextField form={form} name="budget_min" inputMode="decimal" label={t("create.budgetMin")} />
        <TextField form={form} name="budget_max" label={t("create.budgetMax")} hint={t("create.budgetMaxHint")} autoComplete="off" />
        <SelectField form={form} name="currency" label={t("create.currency")} options={["USD", "EUR", "MXN", "COP", "ARS", "GBP"].map((c) => ({ value: c, label: c }))} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <TextField form={form} name="exchange_date" type="date" label={t("create.exchangeDate")} />
        <TextField form={form} name="exchange_time" type="time" label={t("create.exchangeTime")} />
        <TextField form={form} name="deadline_date" type="date" label={t("create.deadlineDate")} />
        <TextField form={form} name="deadline_time" type="time" label={t("create.deadlineTime")} />
      </div>
      <SelectField form={form} name="timezone" label={t("create.timezone")} options={listTimeZones(g.timezone).map((z) => ({ value: z, label: z.replace(/_/g, " ") }))} />
      {update.isError && <p role="alert" className={errCls}>{t("errors.save")}</p>}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={update.isPending}>{update.isPending && <Loader2 className="animate-spin" aria-hidden />} {t("edit.save")}</Button>
        <Button type="button" variant="ghost" onClick={() => setOpen(false)}>{t("cancel")}</Button>
      </div>
    </form>
  );
}

function ReopenPanel({ groupId }: { groupId: string }) {
  const { t } = useTranslation("santa");
  const reopen = useReopenGroup(groupId);
  return (
    <section className={cn(card, "space-y-2")}>
      <h2 className="text-lg text-ivory">{t("redraw.title")}</h2>
      <p className="text-sm text-muted-foreground">{t("redraw.body")}</p>
      <Confirm title={t("redraw.confirmTitle")} body={t("redraw.confirmBody")} action={t("redraw.action")} onConfirm={() => reopen.mutate(undefined)}
        trigger={<Button variant="outline" className="bg-transparent" disabled={reopen.isPending}>{reopen.isPending && <Loader2 className="animate-spin" aria-hidden />}<Shuffle aria-hidden /> {t("redraw.action")}</Button>} />
      {reopen.isError && <p role="alert" className={errCls}>{t("errors.save")}</p>}
    </section>
  );
}
