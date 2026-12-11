import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { getTimeParts, type TimeParts } from "@/lib/countdown";
import { cn } from "@/lib/utils";

interface CountdownProps {
  /** Target moment; leave it out to render a neutral placeholder. */
  target: Date | null;
  className?: string;
  size?: "md" | "lg";
}

export function Countdown({ target, className, size = "md" }: CountdownProps) {
  const { t } = useTranslation();
  const [parts, setParts] = useState<TimeParts | null>(null);

  useEffect(() => {
    if (!target) return;
    const update = () => setParts(getTimeParts(target, new Date()));
    update();
    const id = window.setInterval(update, 1000);
    return () => window.clearInterval(id);
  }, [target]);

  const units: [keyof Omit<TimeParts, "done">, string][] = [
    ["days", t("countdown.days")],
    ["hours", t("countdown.hours")],
    ["minutes", t("countdown.minutes")],
    ["seconds", t("countdown.seconds")],
  ];

  const label = parts
    ? parts.done
      ? t("countdown.done")
      : t("countdown.label", { d: parts.days, h: parts.hours, m: parts.minutes })
    : "";

  return (
    <div role="timer" aria-label={label} className={cn("flex gap-2 sm:gap-3", className)}>
      {units.map(([key, unit]) => (
        <div
          key={key}
          aria-hidden="true"
          className="flex min-w-0 flex-1 flex-col items-center rounded-lg border border-champagne/25 bg-background/40 px-2 py-2"
        >
          <span
            className={cn(
              "font-heading tabular-nums text-ivory",
              size === "lg" ? "text-4xl sm:text-5xl" : "text-2xl sm:text-3xl",
            )}
          >
            {parts ? String(parts[key]).padStart(2, "0") : "--"}
          </span>
          <span className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">{unit}</span>
        </div>
      ))}
    </div>
  );
}
