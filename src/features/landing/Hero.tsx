import { Link, useHydrated } from "@tanstack/react-router";
import { motion } from "motion/react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { DemoBadge } from "@/design-system/components/Badges";
import { MagicEnvelope } from "@/design-system/components/MagicEnvelope";
import { SnowLayer } from "@/design-system/effects/ParticleLayer";
import { useEffects } from "@/design-system/effects/effects-provider";
import { Garland, GoldDivider, Sparkles } from "@/design-system/components/Festive";
import { CalendarPlus, Dice5, Gift, Tv } from "lucide-react";
import cover from "@/assets/christmas-cover.webp.asset.json";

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
    <section aria-labelledby="hero-title" className="festive-bg relative overflow-hidden">
      <div className="hero-photo" aria-hidden="true"><img src={cover.url} alt="" fetchPriority="high" /></div>
      <SnowLayer count={50} />
      <Sparkles />
      <Garland />
      <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 pb-10 pt-28 sm:px-6 md:grid-cols-[1.1fr_1fr] md:gap-12 md:pb-14 md:pt-36">
        <motion.div
          initial={movement ? { opacity: 0, y: 16 } : false}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
          className="min-w-0"
        >
          <p className="inline-flex items-center gap-2 rounded-full border border-gold/50 bg-ruby-deep/70 px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-gold-light"><span aria-hidden className="size-1.5 rounded-full bg-gold" />{t("hero.eyebrow")}</p>
          <h1 id="hero-title" className="text-gold-shine mt-5 pb-1 text-4xl font-semibold leading-[1.1] sm:text-5xl lg:text-6xl">
            {t("hero.title")}
          </h1>
          <GoldDivider className="mt-4 justify-start" />
          <p className="mt-4 font-heading text-lg italic text-ivory">{t("hero.tagline")}</p>
          <p className="mt-3 max-w-xl text-base leading-relaxed text-ivory/90 sm:text-lg">{t("hero.subtitle")}</p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <Button asChild size="lg" className="btn-gold">
              <Link to="/auth/signup">{t("hero.create")}</Link>
            </Button>
            <Button size="lg" variant="outline" className="border-gold/60 bg-emerald-deep/60 text-ivory backdrop-blur-sm" onClick={explore}>
              {t("hero.explore")}
            </Button>
            <Button asChild size="lg" className="btn-ruby">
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
      <div className="relative mx-auto max-w-6xl px-4 pb-16 sm:px-6 md:pb-20">
        <h2 className="flex items-center gap-2 font-heading text-xl text-ivory"><span aria-hidden className="text-gold">✦</span>{t("quick.title")}</h2>
        <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
          <Link to="/app/celebrations/new" className="quick-tile"><CalendarPlus aria-hidden /><strong>{t("quick.plan")}</strong><small>{t("quick.planSub")}</small></Link>
          <Link to="/app/secret-santa" className="quick-tile quick-ruby"><Gift aria-hidden /><strong>{t("quick.santa")}</strong><small>{t("quick.santaSub")}</small></Link>
          <Link to="/app/games" className="quick-tile quick-ivory"><Dice5 aria-hidden /><strong>{t("quick.games")}</strong><small>{t("quick.gamesSub")}</small></Link>
          <Link to="/app/party-tv" className="quick-tile quick-gold"><Tv aria-hidden /><strong>{t("quick.tv")}</strong><small>{t("quick.tvSub")}</small></Link>
        </div>
      </div>
    </section>
  );
}
