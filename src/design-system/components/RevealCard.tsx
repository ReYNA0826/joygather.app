import { useState, type ReactNode } from "react";
import { motion } from "motion/react";
import { useTranslation } from "react-i18next";
import { useEffects } from "@/design-system/effects/effects-provider";
import { cn } from "@/lib/utils";

interface RevealCardProps {
  front: ReactNode;
  back: ReactNode;
  label?: string;
  onReveal?: () => void;
  className?: string;
}

export function RevealCard({ front, back, label, onReveal, className }: RevealCardProps) {
  const { t } = useTranslation();
  const { movement, play } = useEffects();
  const [revealed, setRevealed] = useState(false);

  const toggle = () => {
    const next = !revealed;
    setRevealed(next);
    if (next) {
      play("sparkle");
      onReveal?.();
    }
  };

  const face = "absolute inset-0 flex flex-col items-center justify-center rounded-xl p-5 text-center [backface-visibility:hidden]";

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={revealed}
      aria-label={revealed ? t("reveal.hide") : (label ?? t("reveal.show"))}
      className={cn(
        "relative block aspect-[3/4] w-full max-w-[15rem] cursor-pointer rounded-xl [perspective:1000px] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-champagne",
        className,
      )}
    >
      <motion.span
        className="absolute inset-0 block [transform-style:preserve-3d]"
        initial={false}
        animate={movement ? { rotateY: revealed ? 180 : 0 } : { rotateY: 0 }}
        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
      >
        <motion.span
          className={cn(face, "border border-champagne/40 bg-burgundy text-ivory")}
          initial={false}
          animate={movement ? { opacity: 1 } : { opacity: revealed ? 0 : 1 }}
          aria-hidden={revealed}
        >
          {front}
        </motion.span>
        <motion.span
          className={cn(face, "border border-champagne/60 bg-ivory text-emerald-deep")}
          style={movement ? { transform: "rotateY(180deg)" } : {}}
          initial={false}
          animate={movement ? { opacity: 1 } : { opacity: revealed ? 1 : 0 }}
          aria-hidden={!revealed}
        >
          {back}
        </motion.span>
      </motion.span>
    </button>
  );
}
