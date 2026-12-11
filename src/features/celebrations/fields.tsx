import type { ReactNode } from "react";
import type { FieldValues, Path, UseFormReturn } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

export const controlCls =
  "flex w-full rounded-md border border-input bg-background/60 px-3 py-2 text-base text-ivory shadow-xs focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring md:text-sm";

function useFieldError<T extends FieldValues>(form: UseFormReturn<T>, name: Path<T>) {
  const { t } = useTranslation("celebrations");
  const err = name.split(".").reduce<unknown>((o, k) => (o as Record<string, unknown> | undefined)?.[k], form.formState.errors) as { message?: string } | undefined;
  return err?.message ? t(`errors.${err.message}`, { defaultValue: t("errors.invalid") }) : null;
}

interface BaseProps<T extends FieldValues> { form: UseFormReturn<T>; name: Path<T>; label: string; hint?: string | undefined; className?: string | undefined }

function Wrap<T extends FieldValues>({ form, name, label, hint, className, children }: BaseProps<T> & { children: (aria: Record<string, unknown>) => ReactNode }) {
  const error = useFieldError(form, name);
  const id = `f-${name}`;
  const describedBy = [error ? `${id}-err` : null, hint ? `${id}-hint` : null].filter(Boolean).join(" ") || undefined;
  return (
    <div className={cn("space-y-1.5", className)}>
      <Label htmlFor={id} className="text-ivory">{label}</Label>
      {children({ id, "aria-invalid": error ? true : undefined, "aria-describedby": describedBy })}
      {hint && <p id={`${id}-hint`} className="text-xs text-muted-foreground">{hint}</p>}
      {error && <p id={`${id}-err`} role="alert" className="text-sm text-[hsl(0_85%_75%)]">{error}</p>}
    </div>
  );
}

export function TextField<T extends FieldValues>(p: BaseProps<T> & { type?: string; inputMode?: "decimal" | "numeric" | "email" | "tel" | "url"; autoComplete?: string; placeholder?: string }) {
  return <Wrap {...p}>{(aria) => <Input {...aria} type={p.type ?? "text"} inputMode={p.inputMode} autoComplete={p.autoComplete} placeholder={p.placeholder} {...p.form.register(p.name)} />}</Wrap>;
}

export function TextAreaField<T extends FieldValues>(p: BaseProps<T> & { rows?: number }) {
  return <Wrap {...p}>{(aria) => <textarea {...aria} rows={p.rows ?? 3} className={controlCls} {...p.form.register(p.name)} />}</Wrap>;
}

export function SelectField<T extends FieldValues>(p: BaseProps<T> & { options: { value: string; label: string }[] }) {
  return (
    <Wrap {...p}>
      {(aria) => (
        <select {...aria} className={cn(controlCls, "h-10")} {...p.form.register(p.name)}>
          {p.options.map((o) => <option key={o.value} value={o.value} className="bg-forest">{o.label}</option>)}
        </select>
      )}
    </Wrap>
  );
}

export function ChoiceField<T extends FieldValues>(p: BaseProps<T> & { options: { value: string; label: string; body?: string }[] }) {
  const current = p.form.watch(p.name) as string;
  const error = useFieldError(p.form, p.name);
  return (
    <fieldset className={cn("space-y-2", p.className)}>
      <legend className="mb-2 text-sm font-medium text-ivory">{p.label}</legend>
      <div className="grid gap-2 sm:grid-cols-2">
        {p.options.map((o) => (
          <label key={o.value} className={cn("cursor-pointer rounded-xl border p-3 transition-colors has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring",
            current === o.value ? "border-champagne bg-champagne/10" : "border-border bg-card/40 hover:border-champagne/50")}>
            <input type="radio" value={o.value} className="sr-only" {...p.form.register(p.name)} />
            <span className="block text-sm font-semibold text-ivory">{o.label}</span>
            {o.body && <span className="mt-1 block text-xs text-muted-foreground">{o.body}</span>}
          </label>
        ))}
      </div>
      {error && <p role="alert" className="text-sm text-[hsl(0_85%_75%)]">{error}</p>}
    </fieldset>
  );
}
