import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Clapperboard, Lock, Mic, MonitorPlay, Tv } from "lucide-react";
import { adminRoleQuery } from "@/features/admin/api";
import { showQuery } from "./api";
import { sceneLabel } from "./program";

const card =
  "group flex flex-col gap-3 rounded-2xl border border-champagne/30 bg-emerald-deep/60 p-6 transition-colors hover:border-champagne/70 hover:bg-emerald-deep/80";

export function SantaVipHome({ userId }: { userId: string }) {
  const role = useQuery(adminRoleQuery(userId));
  if (role.isPending)
    return (
      <p role="status" className="text-ivory/70">
        Cargando…
      </p>
    );
  if (role.data !== true) return <SantaVipLocked />;
  return <Home ownerId={userId} />;
}

export function SantaVipLocked() {
  return (
    <section className="mx-auto max-w-lg py-12 text-center">
      <Lock className="mx-auto size-10 text-champagne" aria-hidden />
      <h1 className="mt-4 font-display text-3xl text-ivory">Sección privada</h1>
      <p className="mt-3 text-ivory/70">Santa VIP es solo para la anfitriona.</p>
    </section>
  );
}

function Home({ ownerId }: { ownerId: string }) {
  const show = useQuery(showQuery(ownerId, 5000));
  const scene = show.data?.scene ?? { kind: "idle" as const };
  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-champagne">
          Elio Vázquez Immigration Law Team
        </p>
        <h1 className="font-display text-4xl text-ivory sm:text-5xl">
          The North Pole Private Christmas Experience
        </h1>
        <p className="max-w-2xl text-ivory/70">
          Fiesta de Navidad e inauguración de Orlando Visas Center · 19 de diciembre de 2026. Todo
          lo de Santa está aquí, aparte de JoyGather y solo en la web.
        </p>
      </header>

      <p className="flex items-center gap-2 rounded-2xl border border-champagne/40 bg-emerald-deep/80 px-4 py-3 text-sm">
        <MonitorPlay className="size-4 shrink-0 text-champagne" aria-hidden />
        En la tele ahora: <strong>{sceneLabel(scene)}</strong>
      </p>

      <div className="grid gap-4 md:grid-cols-3">
        <Link to="/santa-vip/control" className={card}>
          <Clapperboard className="size-8 text-champagne" aria-hidden />
          <h2 className="font-display text-2xl text-ivory">Cuarto de control</h2>
          <p className="text-sm text-ivory/70">
            Decide qué sale en la tele: espera, videos de Santa, premios, regalos y Santa en vivo.
          </p>
        </Link>
        <a href="/santa-tv" target="_blank" rel="noopener" className={card}>
          <Tv className="size-8 text-champagne" aria-hidden />
          <h2 className="font-display text-2xl text-ivory">Pantalla de Santa</h2>
          <p className="text-sm text-ivory/70">
            Ábrela en la computadora conectada a la tele, con tu misma cuenta, y toca «Activar
            pantalla» una vez.
          </p>
        </a>
        <Link to="/santa-vip/control" hash="santa-en-vivo" className={card}>
          <Mic className="size-8 text-champagne" aria-hidden />
          <h2 className="font-display text-2xl text-ivory">Santa en vivo</h2>
          <p className="text-sm text-ivory/70">
            Santa conversa con el equipo con la voz de Jerry B. Santa (agente de ElevenLabs). Se
            inicia y se termina desde el Cuarto de control.
          </p>
        </Link>
      </div>
    </div>
  );
}
