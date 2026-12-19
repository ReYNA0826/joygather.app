import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { ArrowLeft, ArrowRight, Dices, Gift, Loader2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useBillingAccess } from "@/features/billing/access";
import { setMode, twist } from "./api";
import { WE_MODES, type WeGame, type WeMode, type WeTwist } from "./rules";
import { cn } from "@/lib/utils";
import { isNativeApp } from "@/lib/platform";
import { VariantDisplay } from "./VariantDisplay";

const card = "host-surface rounded-lg border border-border p-5";

/** Lobby picker. Premium-only modes are also enforced by the database. */
export function ModePicker({ g }: { g: WeGame }) {
  const { t } = useTranslation("elephant");
  const qc = useQueryClient();
  const access = useBillingAccess();
  const premium = access.data?.premium === true;
  // Store apps: Premium-only modes are left out instead of shown locked with a "Premium" tag.
  const modes = isNativeApp() && !premium ? WE_MODES.filter((m) => m === "classic" || m === g.mode) : WE_MODES;
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const pick = async (m: WeMode) => {
    setBusy(true); setErr(null);
    try { const r = await setMode(g.id, m); if (r !== "ok") setErr(r === "premium" ? "premium" : "generic"); }
    catch { setErr("generic"); } finally { setBusy(false); void qc.invalidateQueries({ queryKey: ["we-host", g.id] }); }
  };
  return (
    <section className={cn(card, "space-y-3")}>
      <h2 className="text-lg text-ivory">{t("modes.title")}</h2>
      <div role="radiogroup" aria-label={t("modes.title")} className="grid gap-2 sm:grid-cols-2">
        {modes.map((m) => {
          const locked = m !== "classic" && !premium;
          return (
            <Button key={m} type="button" variant="outline" role="radio" aria-checked={g.mode === m} disabled={busy || locked} onClick={() => void pick(m)}
              className={cn("h-auto flex-col items-start whitespace-normal rounded-lg px-4 py-3 text-left disabled:opacity-60", g.mode === m ? "border-champagne bg-champagne/10" : "border-border hover:bg-accent")}>
              <span className="block text-sm font-semibold text-ivory">{t(`modes.${m}.name`)}{locked && <span className="ml-2 text-xs text-champagne">Premium</span>}</span>
              <span className="mt-0.5 block text-xs text-muted-foreground">{t(`modes.${m}.hint`)}</span>
            </Button>
          );
        })}
      </div>
      {err && <p role="alert" className="text-sm text-[hsl(0_85%_75%)]">{t(`modes.errors.${err}`)}</p>}
    </section>
  );
}

export function TwistText({ tw, className }: { tw: WeTwist; className?: string }) {
  const { t } = useTranslation("elephant");
  const lead = tw.mode === "magic_dice" ? t("twist.dice", { value: tw.value }) : tw.mode === "magic_wheel" ? t("twist.wheel", { value: tw.value }) : "";
  return <p className={className}>{lead} {t(`twist.effects.${tw.effect}`, { gift: tw.gift ?? "" })}</p>;
}

/** Host control: the server decides the result; the button only asks for it. */
export function TwistPanel({ g }: { g: WeGame }) {
  const { t } = useTranslation("elephant");
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(false);
  if (g.mode === "classic" || !["playing", "final_swap", "finished"].includes(g.status)) return null;
  const go = async (action?: "left" | "right") => {
    setBusy(true); setErr(false);
    try { const r = await twist(g.id, g.version, action); if ("error" in r) setErr(true); }
    catch { setErr(true); } finally { setBusy(false); void qc.invalidateQueries({ queryKey: ["we-host", g.id] }); }
  };
  const Icon = g.mode === "magic_dice" ? Dices : g.mode === "mystery_gifts" ? Gift : Sparkles;
  return (
    <section className={cn(card, "space-y-3 border-champagne/40")} aria-live="polite">
      <h2 className="text-lg text-ivory">{t(`modes.${g.mode}.name`)}</h2>
      <p className="text-sm text-muted-foreground">{t(`modes.${g.mode}.host`)}</p>
      <div className="flex flex-wrap gap-2">
        {g.mode === "left_right_story" ? <>
          <Button disabled={busy} onClick={() => void go("left")}><ArrowLeft aria-hidden />{t("twist.left")}</Button>
          <Button disabled={busy} onClick={() => void go("right")}>{t("twist.right")}<ArrowRight aria-hidden /></Button>
        </> : <Button disabled={busy} onClick={() => void go()}>{busy ? <Loader2 className="animate-spin" aria-hidden /> : <Icon aria-hidden />}{t(`modes.${g.mode}.action`)}</Button>}
      </div>
      <VariantDisplay g={g} />
      {err && <p role="alert" className="text-sm text-[hsl(0_85%_75%)]">{t("modes.errors.twist")}</p>}
    </section>
  );
}
