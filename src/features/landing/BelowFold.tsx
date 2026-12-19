import type { ComponentType } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "@tanstack/react-router";
import { ArrowRight, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { ComingSoonBadge, DemoBadge } from "@/design-system/components/Badges";
import { cn } from "@/lib/utils";
import { useIsNativeApp } from "@/lib/platform";
import { GoldDivider } from "@/design-system/components/Festive";
import { Crown } from "lucide-react";
import {
  CardDemo,
  GamesDemo,
  GivingTreeDemo,
  InvitationDemo,
  JollyDemo,
  PartyTvDemo,
  SecretSantaDemo,
  WhiteElephantDemo,
} from "./demos";

type ExperiencePath = "/app/celebrations/new" | "/app/secret-santa" | "/app/white-elephant" | "/app/cards" | "/app/games" | "/app/party-tv" | "/app/wishes" | "/app/memories";
const experiences: { id: string; Demo: ComponentType | null; to?: ExperiencePath }[] = [
  { id: "invitations", Demo: InvitationDemo, to: "/app/celebrations/new" },
  { id: "secretSanta", Demo: SecretSantaDemo, to: "/app/secret-santa" },
  { id: "whiteElephant", Demo: WhiteElephantDemo, to: "/app/white-elephant" },
  { id: "cards", Demo: CardDemo, to: "/app/cards" },
  { id: "games", Demo: GamesDemo, to: "/app/games" },
  { id: "partyTv", Demo: PartyTvDemo, to: "/app/party-tv" },
  { id: "givingTree", Demo: GivingTreeDemo, to: "/app/wishes" },
  { id: "albums", Demo: null, to: "/app/memories" },
  { id: "jolly", Demo: JollyDemo },
];

function SectionHeading({ eyebrow, title, intro, id }: { eyebrow: string; title: string; intro?: string; id: string }) {
  return (
    <div className="mx-auto max-w-2xl text-center">
      <p className="text-xs font-semibold uppercase tracking-[0.22em] text-gold-light">{eyebrow}</p>
      <h2 id={id} className="text-gold-shine mt-3 pb-1 text-3xl font-semibold sm:text-4xl">{title}</h2>
      <GoldDivider className="mt-3" />
      {intro ? <p className="mt-4 text-muted-foreground">{intro}</p> : null}
    </div>
  );
}

function Experiences() {
  const { t } = useTranslation("landing");
  return (
    <section id="experiences" aria-labelledby="experiences-title" className="scroll-mt-20 px-4 py-20 sm:px-6 sm:py-28">
      <SectionHeading id="experiences-title" eyebrow={t("experiences.eyebrow")} title={t("experiences.title")} intro={t("experiences.intro")} />
      <div className="mx-auto mt-14 max-w-6xl space-y-6">
        {experiences.map(({ id, Demo, to }, i) => (
          <article
            key={id}
            aria-labelledby={`exp-${id}`}
            className="exp-card grid gap-8 rounded-3xl p-6 sm:p-10 md:grid-cols-2 md:items-center"
          >
            <div className={cn("min-w-0", i % 2 === 1 && "md:order-2")}>
              <div className="flex flex-wrap items-center gap-2">
                <span className="exp-number">{String(i + 1).padStart(2, "0")}</span>
                {!to && <ComingSoonBadge />}
              </div>
              <h3 id={`exp-${id}`} className="mt-4 text-2xl text-ivory sm:text-3xl">{t(`experiences.${id}.title`)}</h3>
              <p className="mt-3 max-w-md leading-relaxed text-muted-foreground">{t(`experiences.${id}.body`)}</p>
              {to && <Button asChild className={cn("mt-5 h-auto min-h-11 whitespace-normal rounded-full px-5 text-left", i % 2 ? "btn-ruby" : "btn-gold")}><Link to={to}>{t(`experiences.${id}.cta`)}<ArrowRight className="shrink-0" aria-hidden /></Link></Button>}
            </div>
            <div className="relative flex min-h-56 flex-col items-center justify-center gap-4 exp-stage rounded-2xl p-6 pt-12">
              {Demo ? (
                <>
                  <DemoBadge className="absolute left-4 top-4" />
                  <Demo />
                </>
              ) : (
                <p className="text-sm text-muted-foreground">{t("experiences.noDemo")}</p>
              )}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

function Pricing() {
  const { t } = useTranslation("landing");
  const native = useIsNativeApp();
  const features = t("pricing.features", { returnObjects: true }) as string[];
  if (native) return null;
  return (
    <section aria-labelledby="pricing-title" className="festive-bg px-4 py-20 sm:px-6 sm:py-28">
      <SectionHeading id="pricing-title" eyebrow={t("pricing.eyebrow")} title={t("pricing.title")} />
      <div className="mx-auto mt-12 grid max-w-4xl gap-6 md:grid-cols-2">
        <div className="rounded-3xl border border-gold/40 bg-card p-8 shadow-[0_24px_50px_-30px_rgb(0_0_0/.8)]">
          <h3 className="text-2xl text-ivory">{t("pricing.freeName")}</h3>
          <p className="mt-2 text-sm text-muted-foreground">{t("pricing.freeBody")}</p>
          <ul className="mt-6 space-y-3">
            {features.map((f) => (
              <li key={f} className="flex gap-3 text-sm">
                <Check className="mt-0.5 size-4 shrink-0 text-gold" aria-hidden="true" />
                <span>{f}</span>
              </li>
            ))}
          </ul>
          <Button asChild className="btn-ruby mt-6 h-auto min-h-11 whitespace-normal rounded-full px-5"><Link to="/app/celebrations/new">{t("pricing.startFree")}<ArrowRight aria-hidden /></Link></Button>
        </div>
        <div className="flex flex-col rounded-3xl border-2 border-gold bg-[linear-gradient(150deg,color-mix(in_oklab,var(--ruby-deep)_70%,transparent),var(--emerald-deep))] p-8 shadow-[0_24px_60px_-28px_color-mix(in_oklab,var(--gold)_70%,transparent)]">
          <div className="flex flex-wrap items-center gap-3">
            <Crown className="size-6 text-gold" aria-hidden /><h3 className="text-gold-shine text-2xl font-semibold">{t("pricing.premiumName")}</h3>
          </div>
          <p className="mt-2 text-sm text-ivory/90">{t("pricing.premiumBody")}</p>
          <p className="mt-4 text-sm text-ivory/75">{t("pricing.premiumAvailability")}</p>
          <Button asChild className="btn-gold mt-6 h-auto min-h-11 self-start whitespace-normal rounded-full px-5"><Link to="/app/plans">{t("pricing.viewPlans")}<ArrowRight aria-hidden /></Link></Button>
        </div>
      </div>
    </section>
  );
}

function Faq() {
  const { t } = useTranslation("landing");
  const items = t("faq.items", { returnObjects: true }) as { q: string; a: string }[];
  return (
    <section aria-labelledby="faq-title" className="px-4 py-20 sm:px-6 sm:py-28">
      <SectionHeading id="faq-title" eyebrow={t("faq.eyebrow")} title={t("faq.title")} />
      <Accordion type="single" collapsible className="mx-auto mt-10 max-w-2xl">
        {items.map((item, i) => (
          <AccordionItem key={item.q} value={`faq-${i}`}>
            <AccordionTrigger className="text-left text-base">{item.q}</AccordionTrigger>
            <AccordionContent className="text-muted-foreground">{item.a}</AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </section>
  );
}

export default function BelowFold() {
  return (
    <>
      <Experiences />
      <Pricing />
      <Faq />
    </>
  );
}
