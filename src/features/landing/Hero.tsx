import { Link, useHydrated } from "@tanstack/react-router";
import { motion } from "motion/react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { DemoBadge } from "@/design-system/components/Badges";
import { MagicEnvelope } from "@/design-system/components/MagicEnvelope";
import { SnowLayer } from "@/design-system/effects/ParticleLayer";
import { useEffects } from "@/design-system/effects/effects-provider";

export function Hero({ onExplore }: { onExplore: () => void }) {
  const hydrated = useHydrated();
  const { t } = useTranslation("landing", hydrated ? {} : { lng: "es" });
  const { movement } = useEffects();

  const explore = () => {
    onExplore();
    // Wait a frame so the lazily loaded sections exist before scrolling.
    requestAnimationFrame(() => requestAnimationFrame(() => document.getElementById("experiences")?.scrollIntoView()));
  };

  return (
    <section aria-labelledby="hero-title" className="glow-warm relative overflow-hidden">
      <SnowLayer count={50} />
      <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 pb-16 pt-10 sm:px-6 md:grid-cols-[1.1fr_1fr] md:gap-12 md:pb-24 md:pt-20">
        <motion.div
          initial={movement ? { opacity: 0, y: 16 } : false}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
          className="min-w-0"
        >
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-champagne">{t("hero.eyebrow")}</p>
          <h1 id="hero-title" className="mt-4 text-4xl leading-[1.08] text-ivory sm:text-5xl lg:text-6xl">
            {t("hero.title")}
          </h1>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">{t("hero.subtitle")}</p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <Button asChild size="lg" className="shadow-[0_0_40px_-10px_var(--champagne)]">
              <Link to="/auth/signup">{t("hero.create")}</Link>
            </Button>
            <Button size="lg" variant="outline" className="bg-transparent" onClick={explore}>
              {t("hero.explore")}
            </Button>
            <Button asChild size="lg" variant="ghost">
              <Link to="/join">{t("hero.join")}</Link>
            </Button>
          </div>
        </motion.div>

        <div className="flex flex-col items-center">
          <MagicEnvelope label={t("hero.envelopeLabel")} className="max-w-[20rem] sm:max-w-sm">
            <div className="flex h-full flex-col items-center justify-start pt-1 text-center">
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-burgundy">{t("hero.letterEyebrow")}</p>
              <p className="mt-2 font-heading text-xl leading-tight sm:text-2xl">{t("hero.letterTitle")}</p>
              <p className="mt-1 text-xs">{t("hero.letterBody")}</p>
              <p className="mt-2 text-[10px] italic opacity-80">{t("hero.letterNote")}</p>
            </div>
          </MagicEnvelope>
          <div className="mt-5 flex items-center gap-3">
            <DemoBadge />
            <span className="text-sm text-muted-foreground">{t("hero.envelopeHint")}</span>
          </div>
        </div>
      </div>
    </section>
  );
}
