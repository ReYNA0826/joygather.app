import { Link } from "@tanstack/react-router";
import { ArrowRight, Gift } from "lucide-react";
import { Button } from "@/components/ui/button";
import { nativePlatform } from "@/lib/native";

// Temporary (Christmas 2026): the host's door to Santa VIP from Administración.
// Web only — never shown inside the App Store / Google Play apps. Remove after the season.
// Spanish on purpose, like the rest of Santa VIP (private tool for one host).
export function SantaVipShortcut() {
  if (nativePlatform()) return null;
  return (
    <Link
      to="/santa-vip"
      className="flex items-center gap-4 rounded-2xl border border-champagne/50 bg-emerald-deep/70 p-5 transition-colors hover:border-champagne hover:bg-emerald-deep sm:p-6"
    >
      <span className="flex size-12 shrink-0 items-center justify-center rounded-full border border-champagne/60 text-champagne">
        <Gift className="size-6" aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-display text-2xl text-ivory">Santa VIP</span>
        <span className="block text-sm text-muted-foreground">
          Fiesta EVLT · 19 dic 2026 — Cuarto de control, Pantalla de Santa y Santa en vivo. Solo en
          la web y solo para ti.
        </span>
      </span>
      <ArrowRight className="size-5 shrink-0 text-champagne" aria-hidden />
    </Link>
  );
}

/** Always-visible Santa VIP button in the app menu (desktop sidebar), host only, web only. */
export function SantaVipNavButton({
  isAdmin,
  className,
}: {
  isAdmin: boolean;
  className?: string;
}) {
  if (!isAdmin || nativePlatform()) return null;
  return (
    <div className={className}>
      <Button
        asChild
        size="lg"
        variant="outline"
        className="w-full border-champagne/70 bg-ruby-deep/80 text-gold-light hover:bg-ruby-deep hover:text-gold-light"
      >
        <Link to="/santa-vip">
          <Gift aria-hidden /> Santa VIP
        </Link>
      </Button>
    </div>
  );
}

/** Compact Santa VIP button for the phone top bar (a ruby circle, easy to spot), host only, web only. */
export function SantaVipTopBarButton({ isAdmin }: { isAdmin: boolean }) {
  if (!isAdmin || nativePlatform()) return null;
  return (
    <Button
      asChild
      size="icon"
      variant="outline"
      className="min-h-11 min-w-11 rounded-full border-champagne/70 bg-ruby-deep/80 text-gold-light hover:bg-ruby-deep hover:text-gold-light"
    >
      <Link to="/santa-vip" aria-label="Santa VIP">
        <Gift aria-hidden />
      </Link>
    </Button>
  );
}
