import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { ComingSoonBadge } from "@/design-system/components/Badges";
import { cn } from "@/lib/utils";

export function EmptyState({ icon: Icon, title, body, soon = true, children, className }: { icon: LucideIcon; title: string; body: string; soon?: boolean; children?: ReactNode; className?: string }) {
  return (
    <section className={cn("rounded-2xl border border-border bg-card/50 p-5", className)}>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-champagne/10 text-champagne"><Icon className="size-5" aria-hidden /></span>
          <h2 className="min-w-0 text-lg text-ivory">{title}</h2>
        </div>
        {soon && <ComingSoonBadge className="shrink-0" />}
      </div>
      <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{body}</p>
      {children}
    </section>
  );
}
