import type { UseFormReturn } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { listTimeZones } from "@/lib/datetime";
import { CELEBRATION_TYPES, PRIVACY, type CelebrationForm } from "./schema";
import { ChoiceField, SelectField, TextAreaField, TextField } from "./fields";

const CURRENCIES = ["USD", "EUR", "MXN", "COP", "ARS", "CLP", "PEN", "GBP", "CAD"];

/** One step of celebration fields; Settings renders every step at once. */
export function CelebrationFields({ form, step }: { form: UseFormReturn<CelebrationForm>; step: number }) {
  const { t } = useTranslation("celebrations");
  const kind = form.watch("location_kind");
  const tz = form.watch("timezone");
  const type = form.watch("celebration_type");
  if (step === 0)
    return (
      <div className="space-y-4">
        <TextField form={form} name="title" label={t("form.title")} placeholder={t("form.titlePlaceholder")} />
        <ChoiceField form={form} name="celebration_type" label={t("form.type")} options={CELEBRATION_TYPES.map((v) => ({ value: v, label: t(`types.${v}`) }))} />
        {type === "other" && <TextField form={form} name="celebration_type_label" label={t("form.typeOther")} placeholder={t("form.typeOtherPlaceholder")} />}
        <TextAreaField form={form} name="description" label={t("form.description")} hint={t("form.optional")} rows={4} />
      </div>
    );
  if (step === 1)
    return (
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField form={form} name="date" type="date" label={t("form.date")} />
        <TextField form={form} name="time" type="time" label={t("form.time")} />
        <SelectField form={form} name="timezone" label={t("form.timezone")} hint={t("form.timezoneHint")} className="sm:col-span-2"
          options={listTimeZones(tz).map((z) => ({ value: z, label: z.replace(/_/g, " ") }))} />
      </div>
    );
  if (step === 2)
    return (
      <div className="space-y-4">
        <ChoiceField form={form} name="location_kind" label={t("form.locationKind")} options={[
          { value: "physical", label: t("form.physical"), body: t("form.physicalBody") },
          { value: "virtual", label: t("form.virtual"), body: t("form.virtualBody") },
        ]} />
        <TextField form={form} name="location_text" label={kind === "virtual" ? t("form.locationTextVirtual") : t("form.locationText")} hint={t("form.optional")} autoComplete="street-address" />
        <TextField form={form} name="location_url" type="url" inputMode="url" label={t("form.locationUrl")} placeholder="https://" hint={kind === "virtual" ? undefined : t("form.optional")} />
      </div>
    );
  if (step === 3)
    return (
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField form={form} name="dress_code" label={t("form.dressCode")} placeholder={t("form.dressCodePlaceholder")} hint={t("form.optional")} className="sm:col-span-2" />
        <TextField form={form} name="budget_amount" inputMode="decimal" label={t("form.budget")} hint={t("form.budgetHint")} />
        <SelectField form={form} name="budget_currency" label={t("form.currency")} options={CURRENCIES.map((c) => ({ value: c, label: c }))} />
        <TextField form={form} name="expected_guests" inputMode="numeric" label={t("form.expectedGuests")} hint={t("form.optional")} />
      </div>
    );
  return (
    <ChoiceField form={form} name="privacy" label={t("form.privacy")} options={PRIVACY.map((p) => ({ value: p, label: t(`privacy.${p}`), body: t(`privacy.${p}Body`) }))} />
  );
}
