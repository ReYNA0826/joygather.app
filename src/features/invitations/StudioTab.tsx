import { useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Check, Loader2, Monitor, Smartphone, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { formatInZone } from "@/lib/datetime";
import { PremiumNotice } from "@/features/billing/access";
import { useOrderedDraft } from "@/lib/use-ordered-draft";
import { cn } from "@/lib/utils";
import type { Celebration } from "@/features/celebrations/api";
import { ALLOWED_ACCENTS, LIMITS, SCHEMES, TEMPLATES, normalizeDesign, sameDesign, withTemplate, type InvitationDesign } from "./design";
import { InvitationCard } from "./InvitationCard";
import { invitationDesignQuery, usePublishDesign, useSaveDraft } from "./api";

const swatch: Record<string, string> = {
  emerald: "bg-emerald-deep", burgundy: "bg-burgundy", midnight: "bg-midnight", ivory: "bg-ivory", champagne: "bg-champagne", snow: "bg-snow",
};

export function StudioTab({ celebration: c }: { celebration: Celebration }) {
  const { t } = useTranslation("studio");
  const q = useQuery(invitationDesignQuery(c.id));
  if (q.isPending) return <p role="status" className="text-muted-foreground">{t("loading")}</p>;
  if (q.isError) return <div><p role="alert" className="text-destructive">{t("errors.load")}</p><Button onClick={() => void q.refetch()}>{t("common:requests.retry")}</Button></div>;
  return <Studio key={c.id} c={c} initial={q.data.draft ?? normalizeDesign({})} published={q.data.published} publishedAt={q.data.publishedAt} />;
}

function Studio({ c, initial, published, publishedAt }: { c: Celebration; initial: InvitationDesign; published: InvitationDesign | null; publishedAt: string | null }) {
  const { t, i18n } = useTranslation("studio");
  const { t: common } = useTranslation("common");
  const [device, setDevice] = useState<"mobile" | "desktop">("mobile");
  const save = useSaveDraft(c.id);
  const publish = usePublishDesign(c.id);
  const [publishing, setPublishing] = useState(false);
  const [publishFailed, setPublishFailed] = useState(false);
  const operationInFlight = useRef(false);
  const draft = useOrderedDraft(`invitation:${c.id}`, initial, value => save.mutateAsync(value), normalizeDesign, 800);
  const d = draft.value;
  const setD = draft.setValue;
  const publishLatest = async () => {
    if (operationInFlight.current) return;
    operationInFlight.current = true;
    setPublishing(true);
    try {
      await draft.afterSave(value => publish.mutateAsync(value));
      setPublishFailed(false);
    } catch {
      // Keep publication intent even if its prerequisite save failed or a later edit clears draft.error.
      setPublishFailed(true);
    } finally { operationInFlight.current = false; setPublishing(false); }
  };
  const retry = async () => {
    if (publishFailed) return publishLatest();
    if (operationInFlight.current) return;
    operationInFlight.current = true;
    setPublishing(true);
    try { await draft.flush(); } catch { /* Visible save error below. */ }
    finally { operationInFlight.current = false; setPublishing(false); }
  };

  const set = (patch: Partial<InvitationDesign>) => setD((prev) => normalizeDesign({ ...prev, ...patch }));
  const dirty = draft.dirty;
  const unpublished = !sameDesign(d, published);
  const saveLabel = draft.error ? t("save.error") : draft.saving || dirty ? t("save.saving") : t("save.saved");

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
      <fieldset disabled={publishing} className="min-w-0 space-y-6">
        <fieldset>
          <legend className="text-sm font-semibold text-ivory">{t("template")}</legend>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {TEMPLATES.map((id) => (
              <button key={id} type="button" aria-pressed={d.template === id} onClick={() => setD((p) => withTemplate(p, id))}
                className={cn("min-h-16 rounded-xl border p-3 text-left text-sm transition-colors", d.template === id ? "border-champagne bg-champagne/10 text-ivory" : "border-border bg-card/40 text-ivory/80 hover:border-champagne/50")}>
                <span className="block font-semibold">{t(`templates.${id}.name`)}</span>
                <span className="mt-0.5 block text-xs text-muted-foreground">{t(`templates.${id}.body`)}</span>
              </button>
            ))}
          </div>
        </fieldset>

        <div className="space-y-4">
          <TextInput id="headline" label={t("fields.headline")} hint={t("fields.headlineHint")} value={d.headline} max={LIMITS.headline} onChange={(v) => set({ headline: v })} />
          <div className="space-y-1.5">
            <Label htmlFor="message">{t("fields.message")}</Label>
            <Textarea id="message" rows={4} value={d.message} maxLength={LIMITS.message} onChange={(e) => set({ message: e.target.value })} />
            <p className="text-right text-xs text-muted-foreground">{d.message.length}/{LIMITS.message}</p>
          </div>
          <TextInput id="closing" label={t("fields.closing")} value={d.closing} max={LIMITS.closing} onChange={(v) => set({ closing: v })} />
        </div>

        {d.template !== "golden_pine" && (
        <fieldset>
          <legend className="text-sm font-semibold text-ivory">{t("fields.background")}</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {SCHEMES.map((s) => (
              <button key={s} type="button" aria-pressed={d.scheme === s} onClick={() => set({ scheme: s })}
                className={cn("flex min-h-11 items-center gap-2 rounded-full border px-3 text-sm", d.scheme === s ? "border-champagne text-ivory" : "border-border text-ivory/75")}>
                <span className={cn("size-5 rounded-full border border-ivory/30", swatch[s])} aria-hidden /> {t(`colors.${s}`)}
              </button>
            ))}
          </div>
        </fieldset>
        )}
        <fieldset>
          <legend className="text-sm font-semibold text-ivory">{t("fields.accent")}</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {ALLOWED_ACCENTS[d.scheme].map((s) => (
              <button key={s} type="button" aria-pressed={d.accent === s} onClick={() => set({ accent: s })}
                className={cn("flex min-h-11 items-center gap-2 rounded-full border px-3 text-sm", d.accent === s ? "border-champagne text-ivory" : "border-border text-ivory/75")}>
                <span className={cn("size-5 rounded-full border border-ivory/30", swatch[s])} aria-hidden /> {t(`colors.${s}`)}
              </button>
            ))}
          </div>
          <p className="mt-2 text-xs text-muted-foreground">{t("fields.accentHint")}</p>
        </fieldset>

        <div className="space-y-3 rounded-2xl border border-border bg-card/50 p-4">
          <p className="text-xs text-muted-foreground" role={draft.error ? "alert" : "status"} aria-live="polite">{saveLabel}</p>
          {(draft.error || publishFailed) && <Button variant="outline" type="button" disabled={publishing} onClick={() => void retry()}>{common("requests.retry")}</Button>}
          <p className="text-sm text-ivory/85">
            {published
              ? unpublished ? t("publish.changes") : t("publish.live", { date: formatInZone(publishedAt ?? new Date().toISOString(), c.timezone, i18n.language, { dateStyle: "medium", timeStyle: "short" }) })
              : t("publish.never")}
          </p>
          <Button className="w-full" disabled={publishing || (!unpublished && published !== null)}
            onClick={() => void publishLatest()}>
            {publishing ? <Loader2 className="animate-spin" aria-hidden /> : !unpublished && published ? <Check aria-hidden /> : <Send aria-hidden />}
            {!unpublished && published ? t("publish.published") : t("publish.action")}
          </Button>
          {publish.isError && (publish.error.message.includes("billing_premium_required") ? <PremiumNotice /> : <p role="alert" className="text-sm text-destructive">{t("errors.publish")}</p>)}
          <p className="text-xs text-muted-foreground">{t("publish.note")}</p>
        </div>
      </fieldset>

      <section aria-label={t("preview.title")} className="min-w-0">
        <div className="mb-3 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
          <h2 className="min-w-0 text-lg text-ivory">{t("preview.title")}</h2>
          <div className="flex rounded-full border border-border p-1" role="group" aria-label={t("preview.device")}>
            {(["mobile", "desktop"] as const).map((k) => (
              <button key={k} type="button" aria-pressed={device === k} onClick={() => setDevice(k)}
                className={cn("flex min-h-9 items-center gap-1.5 rounded-full px-3 text-xs", device === k ? "bg-champagne text-emerald-deep" : "text-ivory/80")}>
                {k === "mobile" ? <Smartphone className="size-4" aria-hidden /> : <Monitor className="size-4" aria-hidden />} {t(`preview.${k}`)}
              </button>
            ))}
          </div>
        </div>
        <div className="overflow-x-auto rounded-2xl border border-border bg-background/60 p-4">
          <div className={cn("surface-night mx-auto rounded-xl px-3 py-8 transition-all", device === "mobile" ? "w-[360px] max-w-full" : "w-[760px] min-w-[560px] px-10")}>
            <InvitationCard design={d} data={c} guestName={t("preview.sampleGuest")} />
          </div>
        </div>
        <p className="mt-2 text-xs text-muted-foreground">{t("preview.note")}</p>
      </section>
    </div>
  );
}

function TextInput({ id, label, hint, value, max, onChange }: { id: string; label: string; hint?: string; value: string; max: number; onChange: (v: string) => void }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} value={value} maxLength={max} onChange={(e) => onChange(e.target.value)} aria-describedby={hint ? `${id}-hint` : undefined} />
      {hint && <p id={`${id}-hint`} className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}
