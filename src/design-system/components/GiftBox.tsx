import { useState, type ReactNode } from "react";
import { motion } from "motion/react";
import { useTranslation } from "react-i18next";
import { useEffects } from "@/design-system/effects/effects-provider";
import { cn } from "@/lib/utils";

interface GiftBoxProps {
  children: ReactNode;
  label?: string;
  onOpen?: () => void;
  className?: string;
}

export function GiftBox({ children, label, onOpen, className }: GiftBoxProps) {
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
    <div className={cn("relative mx-auto w-48 pt-24", className)}>
      <motion.div
        className="absolute inset-x-0 top-0 flex h-24 items-end justify-center text-center"
        initial={false}
        animate={movement ? { opacity: open ? 1 : 0, y: open ? 0 : 30, scale: open ? 1 : 0.9 } : { opacity: open ? 1 : 0 }}
        transition={{ duration: movement ? 0.6 : 0.3, ease, delay: open ? 0.25 : 0 }}
        aria-hidden={!open}
        aria-live="polite"
      >
        {open ? children : null}
      </motion.div>
      <div className="relative h-40">
        {/* Lid */}
        <motion.div
          className="absolute inset-x-[-6%] top-0 z-20 h-9 rounded-sm bg-burgundy shadow-md"
          initial={false}
          animate={movement ? { y: open ? -70 : 0, rotate: open ? -12 : 0, opacity: open ? 0.95 : 1 } : { opacity: open ? 0 : 1 }}
          transition={{ duration: movement ? 0.6 : 0.3, ease }}
          aria-hidden="true"
        >
          <div className="absolute inset-y-0 left-1/2 w-5 -translate-x-1/2 bg-champagne" />
          <div className="absolute -top-6 left-1/2 flex -translate-x-1/2 gap-1">
            <span className="block size-7 rotate-[-30deg] rounded-[50%_50%_10%_50%] border-[3px] border-champagne" />
            <span className="block size-7 rotate-[30deg] rounded-[50%_50%_50%_10%] border-[3px] border-champagne" />
          </div>
        </motion.div>
        {/* Box */}
        <div className="absolute inset-x-0 bottom-0 top-7 rounded-sm bg-burgundy brightness-90" aria-hidden="true">
          <div className="absolute inset-y-0 left-1/2 w-5 -translate-x-1/2 bg-champagne/90" />
        </div>
        <button
          type="button"
          onClick={toggle}
          aria-expanded={open}
          aria-label={open ? t("gift.close") : (label ?? t("gift.open"))}
          className="absolute inset-0 z-30 cursor-pointer rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-champagne"
        />
      </div>
    </div>
  );
}
