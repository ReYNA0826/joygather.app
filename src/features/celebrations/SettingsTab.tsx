import { useState, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { z } from "zod";
import { Loader2, Trash2, UserPlus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { utcToZoned } from "@/lib/datetime";
import { useAppUser } from "@/features/app/use-app-user";
import { cohostsQuery, useAddCohost, useDeleteCelebration, useRemoveCohost, useUpdateCelebration, type Celebration } from "./api";
import { CelebrationFields } from "./CelebrationFields";
import { celebrationSchema, type CelebrationForm } from "./schema";
import { PremiumNotice } from "@/features/billing/access";
import { Confirm } from "./Confirm";
import { CoverEditor } from "./Cover";
import { GroupLinkPanel } from "./GroupLinkPanel";

function toForm(c: Celebration): CelebrationForm {
  const { date, time } = utcToZoned(c.starts_at, c.timezone);
  return {
    title: c.title, celebration_type: c.celebration_type as CelebrationForm["celebration_type"], celebration_type_label: c.celebration_type_label ?? "", date, time, timezone: c.timezone,
    location_kind: c.location_kind as CelebrationForm["location_kind"], location_text: c.location_text ?? "", location_url: c.location_url ?? "",
    description: c.description ?? "", dress_code: c.dress_code ?? "", budget_amount: c.budget_amount != null ? String(c.budget_amount) : "",
    budget_currency: c.budget_currency, expected_guests: c.expected_guests != null ? String(c.expected_guests) : "", privacy: c.privacy as CelebrationForm["privacy"],
  };
}

export function SettingsTab({ celebration: c }: { celebration: Celebration }) {
  const { t } = useTranslation("celebrations");
  const { user } = useAppUser();
  const isOwner = c.owner_id === user.id;
  const navigate = useNavigate();
  const update = useUpdateCelebration(c.id);
  const del = useDeleteCelebration(c.id);
  const form = useForm<CelebrationForm>({ resolver: zodResolver(celebrationSchema), values: toForm(c) });
  const [saved, setSaved] = useState(false);
  const submit = form.handleSubmit((v) => { setSaved(false); update.mutate(v, { onSuccess: () => setSaved(true) }); });

  return (
    <div className="space-y-6">
      <CoverEditor c={c} />
      <section aria-labelledby="settings-group-link" className="space-y-3 rounded-2xl border border-border bg-card/50 p-5">
        <h3 id="settings-group-link" className="text-base text-ivory">{t("shareDialog.groupTitle")}</h3>
        <GroupLinkPanel celebrationId={c.id} title={c.title} />
      </section>
      <form onSubmit={(e) => void submit(e)} noValidate className="space-y-8 rounded-2xl border border-border bg-card/50 p-5 sm:p-7">
        {[0, 1, 2, 3, 4].map((s) => (
          <section key={s} className="space-y-4">
            <h3 className="text-base text-champagne">{t(`new.steps.${["basics", "when", "where", "style", "privacy"][s]}`)}</h3>
            <CelebrationFields form={form} step={s} />
          </section>
        ))}
        {update.isError && (update.error.message.includes("billing_free_limit") ? <PremiumNotice /> : <p role="alert" className="text-sm text-destructive">{t("errors.save")}</p>)}
        <div className="flex items-center gap-3">
          <Button type="submit" disabled={update.isPending}>{update.isPending && <Loader2 className="animate-spin" aria-hidden />} {t("common.save")}</Button>
          <p role="status" className="text-sm text-champagne">{saved ? t("common.saved") : ""}</p>
        </div>
      </form>

      <Cohosts celebrationId={c.id} isOwner={isOwner} />

      {isOwner && (
        <section className="rounded-2xl border border-burgundy/60 bg-burgundy/10 p-5">
          <h3 className="text-base text-ivory">{t("settings.dangerTitle")}</h3>
          <p className="mt-1 text-sm text-muted-foreground">{t("settings.dangerBody")}</p>
          {del.isError && <p role="alert" className="mt-2 text-sm text-[hsl(0_85%_75%)]">{t("errors.save")}</p>}
          <Confirm title={t("settings.deleteTitle", { title: c.title })} body={t("settings.deleteBody")} action={t("settings.delete")}
            onConfirm={() => del.mutate(undefined, { onSuccess: () => void navigate({ to: "/app/celebrations" }) })}
            trigger={<Button variant="outline" className="mt-4 border-burgundy text-ivory hover:bg-burgundy/30"><Trash2 aria-hidden /> {t("settings.delete")}</Button>} />
        </section>
      )}
    </div>
  );
}

function Cohosts({ celebrationId, isOwner }: { celebrationId: string; isOwner: boolean }) {
  const { t } = useTranslation("celebrations");
  const list = useQuery(cohostsQuery(celebrationId));
  const add = useAddCohost(celebrationId);
  const remove = useRemoveCohost(celebrationId);
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!z.string().email().safeParse(email.trim()).success) return setMsg(t("errors.email"));
    setMsg(null);
    add.mutate(email.trim(), { onSuccess: (r) => { setMsg(r === "added" ? t("settings.cohostAdded") : t("settings.cohostNotFound")); if (r === "added") setEmail(""); } });
  };
  return (
    <section className="rounded-2xl border border-border bg-card/50 p-5">
      <h3 className="text-base text-ivory">{t("settings.cohosts")}</h3>
      <p className="mt-1 text-sm text-muted-foreground">{t("settings.cohostsBody")}</p>
      <ul className="mt-4 space-y-2">
        {(list.data ?? []).map((m) => (
          <li key={m.user_id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-lg border border-border px-3 py-2">
            <span className="min-w-0 truncate text-sm text-ivory">{m.display_name || t("settings.unnamed")} <span className="text-muted-foreground">· {t(`settings.role.${m.role}`)}</span></span>
            {isOwner && m.role === "cohost" && (
              <Button size="icon" variant="ghost" onClick={() => remove.mutate(m.user_id)} aria-label={t("settings.removeCohost")}><X aria-hidden /></Button>
            )}
          </li>
        ))}
      </ul>
      {isOwner && (
        <form onSubmit={submit} noValidate className="mt-4 space-y-2">
          <Label htmlFor="cohost-email">{t("settings.cohostEmail")}</Label>
          <div className="flex gap-2">
            <Input id="cohost-email" type="email" inputMode="email" autoComplete="off" value={email} onChange={(e) => setEmail(e.target.value)} />
            <Button type="submit" disabled={add.isPending} className="shrink-0"><UserPlus aria-hidden /> <span className="hidden sm:inline">{t("settings.addCohost")}</span><span className="sr-only sm:hidden">{t("settings.addCohost")}</span></Button>
          </div>
          <p role="status" className="text-sm text-champagne">{add.isError ? t("errors.save") : msg ?? ""}</p>
        </form>
      )}
    </section>
  );
}
