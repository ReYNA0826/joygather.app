import { useState, type ReactNode } from "react";
import { motion } from "motion/react";
import { useTranslation } from "react-i18next";
import { useEffects } from "@/design-system/effects/effects-provider";
import { cn } from "@/lib/utils";

interface MagicEnvelopeProps {
  /** The letter revealed when the seal breaks. */
  children: ReactNode;
  /** Accessible name for the closed envelope, e.g. "Open the invitation". */
  label?: string;
  sealInitial?: string;
  onOpen?: () => void;
  className?: string;
}

export function MagicEnvelope({ children, label, sealInitial = "J", onOpen, className }: MagicEnvelopeProps) {
  const { t } = useTranslation();
  const { movement, play } = useEffects();
  const [open, setOpen] = useState(false);
  const ease = [0.22, 1, 0.36, 1] as const;

  const toggle = () => {
    const next = !open;
    setOpen(next);
    if (next) {
      play("open");
      onOpen?.();
    }
  };

  return (
    <div className={cn("relative mx-auto w-full max-w-sm pt-[42%]", className)}>
      <div className="relative aspect-[4/3] w-full [perspective:1200px]">
        {/* Back of the envelope */}
        <div className="absolute inset-0 rounded-md border border-champagne/30 bg-forest shadow-[0_30px_60px_-30px_rgb(0_0_0/0.7)]" />

        {/* Letter */}
        <motion.div
          className="absolute inset-x-[6%] bottom-[6%] z-10 h-[92%] overflow-hidden rounded-sm bg-ivory p-4 text-emerald-deep shadow-lg sm:p-5"
          initial={false}
          animate={
            movement
              ? { y: open ? "-52%" : "0%", opacity: 1 }
              : { y: open ? "-52%" : "0%", opacity: open ? 1 : 0 }
          }
          transition={movement ? { duration: 0.9, ease, delay: open ? 0.45 : 0 } : { duration: 0.3 }}
          aria-hidden={!open}
        >
          {children}
        </motion.div>

        {/* Front pocket */}
        <div
          className="absolute inset-0 z-20 rounded-md border border-champagne/30 bg-forest"
          style={{ clipPath: "polygon(0 0, 50% 52%, 100% 0, 100% 100%, 0 100%)" }}
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute inset-0 z-20"
          aria-hidden="true"
          style={{
            background:
              "linear-gradient(to top right, transparent calc(50% - 0.5px), color-mix(in oklab, var(--champagne) 35%, transparent) 50%, transparent calc(50% + 0.5px)) left bottom / 50% 100% no-repeat, linear-gradient(to top left, transparent calc(50% - 0.5px), color-mix(in oklab, var(--champagne) 35%, transparent) 50%, transparent calc(50% + 0.5px)) right bottom / 50% 100% no-repeat",
          }}
        />

        {/* Flap */}
        <motion.div
          className="absolute inset-x-0 top-0 h-[58%] origin-top bg-forest [backface-visibility:hidden]"
          style={{ clipPath: "polygon(0 0, 100% 0, 50% 100%)", filter: "brightness(1.12)" }}
          initial={false}
          animate={
            movement
              ? { rotateX: open ? 180 : 0, zIndex: open ? 5 : 30 }
              : { opacity: open ? 0 : 1, zIndex: 30 }
          }
          transition={movement ? { duration: 0.6, ease, delay: open ? 0.2 : 0.5 } : { duration: 0.3 }}
          aria-hidden="true"
        />

        {/* Wax seal, in two halves that break apart */}
        <div className="pointer-events-none absolute left-1/2 top-[50%] z-40 size-16 -translate-x-1/2 -translate-y-1/2 sm:size-20" aria-hidden="true">
          {(["left", "right"] as const).map((side) => (
            <motion.div
              key={side}
              className="absolute inset-0 flex items-center justify-center rounded-full bg-burgundy font-heading text-3xl text-champagne shadow-[0_0_0_3px_color-mix(in_oklab,var(--burgundy)_70%,black),0_8px_20px_-6px_rgb(0_0_0/0.6)] sm:text-4xl"
              style={{ clipPath: side === "left" ? "polygon(0 0, 54% 0, 44% 40%, 56% 62%, 46% 100%, 0 100%)" : "polygon(54% 0, 100% 0, 100% 100%, 46% 100%, 56% 62%, 44% 40%)" }}
              initial={false}
              animate={
                open
                  ? movement
                    ? { x: side === "left" ? -26 : 26, y: 18, rotate: side === "left" ? -24 : 24, opacity: 0 }
                    : { opacity: 0 }
                  : { x: 0, y: 0, rotate: 0, opacity: 1 }
              }
              transition={{ duration: movement ? 0.55 : 0.25, ease }}
            >
              {sealInitial}
            </motion.div>
          ))}
        </div>

        <button
          type="button"
          onClick={toggle}
          aria-expanded={open}
          aria-label={open ? t("envelope.close") : (label ?? t("envelope.open"))}
          className="absolute inset-0 z-50 cursor-pointer rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-champagne"
        />
      </div>
    </div>
  );
}
