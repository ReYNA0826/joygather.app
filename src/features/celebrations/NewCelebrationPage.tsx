import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link, useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { ArrowLeft, ArrowRight, Check, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { browserTimeZone } from "@/lib/datetime";
import { useAppUser } from "@/features/app/use-app-user";
import { PremiumNotice } from "@/features/billing/access";
import { useCreateCelebration } from "./api";
import { CelebrationFields } from "./CelebrationFields";
import { celebrationSchema, STEP_FIELDS, type CelebrationForm } from "./schema";

export function defaultCelebrationValues(): CelebrationForm {
  return {
    title: "", celebration_type: "christmas_party", celebration_type_label: "", date: "", time: "19:00", timezone: browserTimeZone(),
    location_kind: "physical", location_text: "", location_url: "", description: "", dress_code: "",
    budget_amount: "", budget_currency: "USD", expected_guests: "", privacy: "private",
  };
}

const STEPS = ["basics", "when", "where", "style", "privacy"] as const;

export function NewCelebrationPage() {
  const { t } = useTranslation("celebrations");
  const { user } = useAppUser();
  const navigate = useNavigate();
  const create = useCreateCelebration(user.id);
  const [step, setStep] = useState(0);
  const form = useForm<CelebrationForm>({ resolver: zodResolver(celebrationSchema), defaultValues: defaultCelebrationValues(), mode: "onTouched" });
  const last = step === STEPS.length - 1;

  const next = async () => {
    if (await form.trigger(STEP_FIELDS[step])) setStep((s) => s + 1);
  };
  const submit = form.handleSubmit((v) =>
    create.mutate(v, { onSuccess: (row) => void navigate({ to: "/app/celebrations/$id", params: { id: row.id } }) }),
    (errors) => {
      const first = STEP_FIELDS.findIndex((fields) => fields.some((f) => f in errors));
      if (first >= 0) setStep(first);
    });

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Link to="/app/celebrations" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-ivory"><ArrowLeft className="size-4" aria-hidden /> {t("list.title")}</Link>
      <header>
        <h1 className="text-3xl text-ivory sm:text-4xl">{t("new.title")}</h1>
        <p className="mt-2 text-muted-foreground">{t("new.subtitle")}</p>
      </header>
      <ol className="grid grid-cols-5 gap-1.5" aria-label={t("new.progress", { current: step + 1, total: STEPS.length })}>
        {STEPS.map((s, i) => (
          <li key={s} aria-current={i === step ? "step" : undefined}>
            <span className={`block h-1 rounded-full ${i <= step ? "bg-champagne" : "bg-border"}`} />
            <span className={`mt-1.5 hidden text-xs sm:block ${i === step ? "text-champagne" : "text-muted-foreground"}`}>{t(`new.steps.${s}`)}</span>
          </li>
        ))}
      </ol>
      <form onSubmit={(e) => { e.preventDefault(); if (last) void submit(); else void next(); }} noValidate
        className="space-y-6 rounded-2xl border border-border bg-card/50 p-5 sm:p-7">
        <h2 className="text-xl text-ivory">{t(`new.steps.${STEPS[step]}`)}<span className="sr-only"> — {t("new.progress", { current: step + 1, total: STEPS.length })}</span></h2>
        <CelebrationFields form={form} step={step} />
        {create.isError && (create.error.message.includes("billing_free_limit") ? <PremiumNotice /> : <p role="alert" className="text-sm text-destructive">{t("errors.save")}</p>)}
        <div className="flex items-center justify-between gap-3">
          <Button type="button" variant="ghost" onClick={() => setStep((s) => s - 1)} disabled={step === 0}><ArrowLeft aria-hidden /> {t("new.back")}</Button>
          {last ? (
            <Button type="submit" disabled={create.isPending}>{create.isPending ? <Loader2 className="animate-spin" aria-hidden /> : <Check aria-hidden />} {t("new.create")}</Button>
          ) : (
            <Button type="submit">{t("new.next")} <ArrowRight aria-hidden /></Button>
          )}
        </div>
      </form>
    </div>
  );
}
