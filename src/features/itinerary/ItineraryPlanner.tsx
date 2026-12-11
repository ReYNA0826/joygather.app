import { useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useTranslation } from "react-i18next";
import { Check, Clock, LoaderCircle, Plus, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { formatInZone } from "@/lib/datetime";
import type { Celebration } from "@/features/celebrations/api";
import { controlCls } from "@/features/celebrations/fields";
import { generateItinerary, getAiCredits } from "./itinerary.functions";
import { agendaRows, itineraryInput, type Itinerary } from "./schema";

export function ItineraryPlanner({ celebration: c }: { celebration: Celebration }) {
  const { t, i18n } = useTranslation("itinerary");
  const generate = useServerFn(generateItinerary);
  const qc = useQueryClient();
  const fetchCredits = useServerFn(getAiCredits);
  const credits = useQuery({ queryKey: ["ai-credits"], queryFn: () => fetchCredits() });
  const [description, setDescription] = useState(c.description ?? "");
  const [minutes, setMinutes] = useState(120);
  const [plan, setPlan] = useState<Itinerary | null>(null);
  const [pending, setPending] = useState(false);
  const [saving, setSaving] = useState(false);
  const [added, setAdded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (pending || saving) return;
    const input = itineraryInput.safeParse({ celebrationId: c.id, description, minutes, language: i18n.language.startsWith("en") ? "en" : "es" });
    if (!input.success) { setError(t("invalid")); return; }
    setPending(true); setError(null);
    try {
      const result = await generate({ data: input.data });
      if (result.ok) { setPlan(result.plan); setAdded(false); }
      else setError(t(`errors.${result.error}`));
    } catch { setError(t("errors.unavailable")); }
    finally { setPending(false); void qc.invalidateQueries({ queryKey: ["ai-credits"] }); }
  }

  async function save() {
    if (!plan || saving || added || pending) return;
    setSaving(true); setError(null);
    try {
      const { data: last, error: readError } = await supabase.from("celebration_agenda").select("sort").eq("celebration_id", c.id).order("sort", { ascending: false }).limit(1);
      if (readError) throw readError;
      const { error: saveError } = await supabase.from("celebration_agenda").insert(agendaRows(plan, c.id, c.starts_at, (last?.[0]?.sort ?? -1) + 1));
      if (saveError) throw saveError;
      setAdded(true);
      await qc.invalidateQueries({ queryKey: ["celebration", c.id, "agenda"] });
    } catch { setError(t("saveError")); }
    finally { setSaving(false); }
  }

  const rows = plan ? agendaRows(plan, c.id, c.starts_at, 0) : [];
  return (
    <section aria-labelledby="itinerary-heading" className="min-w-0 space-y-5 border-b border-border pb-6">
      <h2 id="itinerary-heading" className="flex items-center gap-2 text-xl text-foreground"><Sparkles className="size-5 shrink-0 text-champagne" aria-hidden />{t("title")}</h2>
      <form onSubmit={(e) => void submit(e)} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="itinerary-description">{t("description")}</Label>
          <textarea id="itinerary-description" className={`${controlCls} min-h-28`} rows={4} maxLength={2000} value={description} onChange={(e) => setDescription(e.target.value)} placeholder={t("placeholder")} aria-describedby="itinerary-privacy" disabled={pending || saving} />
          <p id="itinerary-privacy" className="text-xs text-muted-foreground">{t("privacy")}</p>
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <div className="w-44 space-y-2"><Label htmlFor="itinerary-minutes">{t("duration")}</Label><Input id="itinerary-minutes" type="number" min={30} max={480} step={1} value={Number.isNaN(minutes) ? "" : minutes} onChange={(e) => setMinutes(e.target.valueAsNumber)} disabled={pending || saving} /></div>
          <Button type="submit" disabled={pending || saving} className="min-h-11 whitespace-normal">{pending ? <LoaderCircle className="size-4 motion-safe:animate-spin" aria-hidden /> : <Sparkles className="size-4" aria-hidden />}{t(pending ? "loading" : plan ? "regenerate" : "generate")}</Button>
        </div>
      </form>
      {credits.data && <p className="text-xs text-muted-foreground">{t("credits", { left: Math.max(0, credits.data.limit - credits.data.used), limit: credits.data.limit, date: new Date(credits.data.resets_at).toLocaleDateString(i18n.language, { day: "numeric", month: "long" }) })} {t("creditUse")}</p>}
      {pending && <p role="status" className="text-sm text-muted-foreground">{t("loading")}</p>}
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {plan && <div className="min-w-0 space-y-4">
        <p className="break-words text-foreground">{plan.summary}</p>
        <p className="text-xs text-muted-foreground">{t("review")}</p>
        <ol className="space-y-3">
          {plan.activities.map((a, index) => <li key={index} className="grid min-w-0 grid-cols-[3.5rem_minmax(0,1fr)] gap-3 rounded-lg border border-border bg-card/50 p-3 sm:grid-cols-[5rem_minmax(0,1fr)]">
            <span className="text-sm font-semibold text-champagne">{formatInZone(rows[index]?.starts_at ?? c.starts_at, c.timezone, i18n.language, { timeStyle: "short" })}</span>
            <div className="min-w-0 space-y-1"><h3 className="break-words font-semibold text-foreground">{a.title}</h3><p className="flex items-center gap-1 text-xs text-muted-foreground"><Clock className="size-3" aria-hidden />{t("minutes", { count: a.minutes })}</p><p className="break-words text-sm text-muted-foreground">{a.instructions}</p>{a.materials && <p className="break-words text-xs text-muted-foreground"><span className="font-semibold">{t("materials")}: </span>{a.materials}</p>}</div>
          </li>)}
        </ol>
        <p className="text-xs text-muted-foreground">{t("append")}</p>
        <Button onClick={() => void save()} disabled={pending || saving || added} className="min-h-11">{added ? <Check aria-hidden /> : saving ? <LoaderCircle className="motion-safe:animate-spin" aria-hidden /> : <Plus aria-hidden />}{t(added ? "added" : saving ? "adding" : "add")}</Button>
      </div>}
    </section>
  );
}