import { Link, Outlet } from "@tanstack/react-router";
import { ArrowLeft, ExternalLink, Gift } from "lucide-react";

// Santa VIP lives apart from the JoyGather app menu: web only, one host, one night.
// The copy is Spanish on purpose (private tool, never shown to guests).

const tab =
  "rounded-full px-4 py-2 text-sm text-ivory/75 transition-colors hover:bg-champagne/10 hover:text-ivory";
const tabActive = "bg-champagne/15 text-champagne";

export function SantaVipLayout() {
  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_top,#174D3C_0%,#103B30_45%,#101B35_100%)] text-ivory">
      <header className="sticky top-0 z-30 border-b border-champagne/20 bg-emerald-deep/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3 sm:px-6">
          <Link to="/santa-vip" className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-full border border-champagne/50 text-champagne">
              <Gift className="size-5" aria-hidden />
            </span>
            <span className="leading-tight">
              <span className="block font-display text-xl text-champagne">Santa VIP</span>
              <span className="block text-xs text-ivory/60">Fiesta EVLT · 19 dic 2026</span>
            </span>
          </Link>
          <nav aria-label="Santa VIP" className="flex flex-1 flex-wrap items-center gap-1">
            <Link
              to="/santa-vip"
              activeOptions={{ exact: true }}
              className={tab}
              activeProps={{ className: tabActive, "aria-current": "page" }}
            >
              Inicio
            </Link>
            <Link
              to="/santa-vip/live"
              className={tab}
              activeProps={{ className: tabActive, "aria-current": "page" }}
            >
              Santa en vivo
            </Link>
            <Link
              to="/santa-vip/control"
              className={tab}
              activeProps={{ className: tabActive, "aria-current": "page" }}
            >
              Cuarto de control
            </Link>
            <a href="/santa-tv" target="_blank" rel="noopener" className={tab}>
              Pantalla de Santa <ExternalLink className="ml-1 inline size-3.5" aria-hidden />
            </a>
          </nav>
          <Link
            to="/app"
            className="flex items-center gap-1 text-sm text-ivory/60 hover:text-ivory"
          >
            <ArrowLeft className="size-4" aria-hidden /> Volver a JoyGather
          </Link>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl px-4 pb-16 pt-8 sm:px-6">
        <Outlet />
      </main>
    </div>
  );
}
