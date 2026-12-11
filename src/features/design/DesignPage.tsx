import { useTranslation } from "react-i18next";
import { ComingSoonBadge, DemoBadge } from "@/design-system/components/Badges";
import { Countdown } from "@/design-system/components/Countdown";
import { GiftReveal } from "@/design-system/3d/GiftReveal";
import { MagicEnvelope } from "@/design-system/components/MagicEnvelope";
import { RevealCard } from "@/design-system/components/RevealCard";
import { SplineScene } from "@/design-system/components/SplineScene";
import { GoldDust } from "@/design-system/effects/ParticleLayer";
import { useTheme } from "@/design-system/theme-provider";
import { SplineLab } from "./SplineLab";
import { CardDemo } from "@/features/landing/demos";
import { nextChristmasEve } from "@/lib/countdown";
import { useEffect, useState } from "react";

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-border bg-card/50 p-6">
      <h2 className="text-2xl text-ivory">{title}</h2>
      <div className="mt-5">{children}</div>
    </section>
  );
}

export function DesignPage() {
  const { t } = useTranslation("design");
  const { theme } = useTheme();
  const [target, setTarget] = useState<Date | null>(null);
  useEffect(() => setTarget(nextChristmasEve(new Date())), []);

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-12 sm:px-6">
      <header>
        <h1 className="text-4xl text-ivory">{t("title")}</h1>
        <p className="mt-2 text-muted-foreground">{t("intro")}</p>
      </header>
      <Block title={t("colors")}>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
          {Object.entries(theme.colors).map(([token, hsl]) => (
            <div key={token} className="overflow-hidden rounded-lg border border-border">
              <div className="h-16" style={{ background: `var(--${token})` }} />
              <div className="p-2 text-xs">
                <p className="font-semibold">--{token}</p>
                <p className="text-muted-foreground">{hsl}</p>
              </div>
            </div>
          ))}
        </div>
      </Block>
      <Block title={t("type")}>
        <p className="font-heading text-5xl text-ivory">{t("headingSample")}</p>
        <p className="mt-3">{t("bodySample")}</p>
        <div className="mt-4 flex gap-3"><DemoBadge /><ComingSoonBadge /></div>
      </Block>
      <Block title={t("components")}>
        <div className="grid items-center gap-10 md:grid-cols-2">
          <MagicEnvelope><p className="font-heading text-xl">{t("letter")}</p></MagicEnvelope>
          <div className="flex justify-center"><GiftReveal /></div>
          <div className="flex justify-center"><RevealCard front={<span className="font-heading text-xl">?</span>} back={<span className="font-heading text-2xl">JoyGather</span>} /></div>
          <Countdown target={target} size="lg" />
        </div>
      </Block>
      <Block title={t("splineGift")}>
        <p className="mb-4 text-sm text-muted-foreground">{t("splineGiftNote")}</p>
        <GiftReveal forceSpline />
      </Block>
      <SplineLab />
      <Block title={t("effects")}>
        <div className="grid gap-6 md:grid-cols-3">
          <div className="relative h-56 overflow-hidden rounded-xl bg-background"><GoldDust /></div>
          <div className="flex justify-center"><CardDemo /></div>
          <div>
            <SplineScene posterAlt={t("spline")} className="h-56" />
            <p className="mt-2 text-xs text-muted-foreground">{t("spline")}</p>
          </div>
        </div>
      </Block>
    </div>
  );
}
