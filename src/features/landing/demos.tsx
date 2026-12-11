import { useEffect, useMemo, useState, type MouseEvent } from "react";
import { useTranslation } from "react-i18next";
import { Gift, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Countdown } from "@/design-system/components/Countdown";
import { GiftBox } from "@/design-system/components/GiftBox";
import { RevealCard } from "@/design-system/components/RevealCard";
import { useConfetti } from "@/design-system/effects/confetti";
import { nextChristmasEve } from "@/lib/countdown";
import { cn } from "@/lib/utils";

function useChristmasEve() {
  const [target, setTarget] = useState<Date | null>(null);
  useEffect(() => setTarget(nextChristmasEve(new Date())), []);
  return target;
}

export function InvitationDemo() {
  const { t } = useTranslation("landing");
  const target = useChristmasEve();
  return (
    <div className="w-full max-w-sm">
      <p className="mb-3 text-center font-heading text-lg italic text-ivory">{t("experiences.invitations.demoTitle")}</p>
      <Countdown target={target} />
    </div>
  );
}

export function SecretSantaDemo() {
  const { t } = useTranslation("landing");
  return (
    <RevealCard
      label={t("experiences.secretSanta.label")}
      front={
        <>
          <Gift className="size-8 text-champagne" aria-hidden="true" />
          <span className="mt-4 font-heading text-xl">{t("experiences.secretSanta.front")}</span>
          <span className="mt-3 text-xs uppercase tracking-[0.16em] text-ivory/80">{t("experiences.secretSanta.frontHint")}</span>
        </>
      }
      back={
        <>
          <span className="font-heading text-4xl">{t("experiences.secretSanta.name")}</span>
          <span className="mt-3 text-sm">{t("experiences.secretSanta.wish")}</span>
        </>
      }
    />
  );
}

export function WhiteElephantDemo() {
  const { t } = useTranslation("landing");
  return (
    <GiftBox label={t("experiences.whiteElephant.label")}>
      <div>
        <p className="font-heading text-xl text-ivory">{t("experiences.whiteElephant.inside")}</p>
        <p className="text-xs text-champagne">{t("experiences.whiteElephant.insideHint")}</p>
      </div>
    </GiftBox>
  );
}

export function CardDemo() {
  const { t } = useTranslation("landing");
  const fire = useConfetti();
  const [off, setOff] = useState(false);
  const onClick = (e: MouseEvent<HTMLButtonElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    setOff(!fire({ x: r.left + r.width / 2, y: r.top }));
  };
  return (
    <div className="w-full max-w-xs rounded-lg bg-ivory p-6 text-center text-emerald-deep shadow-xl">
      <Sparkles className="mx-auto size-6 text-burgundy" aria-hidden="true" />
      <p className="mt-3 font-heading text-2xl leading-snug">{t("experiences.cards.message")}</p>
      <p className="mt-2 text-sm italic">{t("experiences.cards.signature")}</p>
      <button
        type="button"
        onClick={onClick}
        className="mt-5 rounded-full bg-burgundy px-4 py-2 text-sm font-semibold text-ivory transition hover:brightness-110"
      >
        {t("experiences.cards.confetti")}
      </button>
      <p role="status" className="mt-2 min-h-4 text-xs">{off ? t("experiences.cards.confettiOff") : ""}</p>
    </div>
  );
}

export function GamesDemo() {
  const { t } = useTranslation("landing");
  const options = t("experiences.games.options", { returnObjects: true }) as string[];
  const [picked, setPicked] = useState<number | null>(null);
  return (
    <div className="w-full max-w-sm">
      <p className="font-heading text-lg text-ivory">{t("experiences.games.question")}</p>
      <div className="mt-4 grid gap-2">
        {options.map((o, i) => (
          <button
            key={o}
            type="button"
            aria-pressed={picked === i}
            onClick={() => setPicked(i)}
            className={cn(
              "rounded-md border border-input px-4 py-2.5 text-left text-sm transition-colors hover:bg-accent",
              picked !== null && i === 0 && "border-champagne bg-champagne text-emerald-deep hover:bg-champagne",
              picked === i && i !== 0 && "bg-burgundy",
            )}
          >
            {o}
          </button>
        ))}
      </div>
      <p role="status" className="mt-3 min-h-5 text-sm text-champagne">
        {picked === null ? "" : picked === 0 ? t("experiences.games.correct") : t("experiences.games.wrong")}
      </p>
    </div>
  );
}

export function PartyTvDemo() {
  const { t } = useTranslation("landing");
  const target = useChristmasEve();
  return (
    <div className="surface-night w-full max-w-md rounded-xl border-4 border-forest p-5 shadow-2xl">
      <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-champagne">{t("experiences.partyTv.now")}</p>
      <p className="mt-1 font-heading text-xl text-ivory">{t("experiences.partyTv.segment")}</p>
      <Countdown target={target} className="mt-4" />
    </div>
  );
}

export function GivingTreeDemo() {
  const { t } = useTranslation("landing");
  const wishes = t("experiences.givingTree.wishes", { returnObjects: true }) as string[];
  const [open, setOpen] = useState<number | null>(null);
  const positions = useMemo(() => ["left-[46%] top-[22%]", "left-[30%] top-[52%]", "left-[60%] top-[64%]"], []);
  return (
    <div className="w-full max-w-xs text-center">
      <div className="relative mx-auto h-44 w-40">
        <div aria-hidden="true" className="absolute inset-x-0 top-0 mx-auto h-40 w-40 bg-forest" style={{ clipPath: "polygon(50% 0, 100% 100%, 0 100%)" }} />
        <div aria-hidden="true" className="absolute bottom-0 left-1/2 h-4 w-5 -translate-x-1/2 bg-burgundy" />
        {wishes.map((_, i) => (
          <button
            key={i}
            type="button"
            aria-pressed={open === i}
            aria-label={t("experiences.givingTree.ornament", { n: i + 1 })}
            onClick={() => setOpen(i)}
            className={cn(
              "absolute size-7 rounded-full border-2 border-champagne transition-transform hover:scale-110",
              open === i ? "bg-champagne" : "bg-burgundy",
              positions[i],
            )}
          />
        ))}
      </div>
      <p role="status" className="mt-3 min-h-6 font-heading text-lg text-ivory">
        {open === null ? <span className="font-sans text-sm text-muted-foreground">{t("experiences.givingTree.hint")}</span> : wishes[open]}
      </p>
    </div>
  );
}

export function JollyDemo() {
  const { t } = useTranslation("landing");
  const qs = t("experiences.jolly.questions", { returnObjects: true }) as { q: string; a: string }[];
  const [active, setActive] = useState<number | null>(null);
  const answer = active === null ? null : qs[active];
  return (
    <div className="w-full max-w-sm">
      <div className="flex flex-wrap gap-2">
        {qs.map((item, i) => (
          <Button key={item.q} size="sm" variant={active === i ? "default" : "outline"} className="rounded-full bg-transparent data-[on=true]:bg-primary" data-on={active === i} aria-pressed={active === i} onClick={() => setActive(i)}>
            {item.q}
          </Button>
        ))}
      </div>
      <div role="status" className="mt-4 min-h-20">
        {answer ? (
          <div className="rounded-lg rounded-tl-none bg-ivory p-4 text-sm text-emerald-deep">
            <p>{answer.a}</p>
            <p className="mt-2 text-[11px] italic">{t("experiences.jolly.sample")}</p>
          </div>
        ) : null}
      </div>
    </div>
  );
}
