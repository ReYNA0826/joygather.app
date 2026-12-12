import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { adminRoleQuery } from "@/features/admin/api";
import { SantaLivePanel } from "@/features/santa-vip/SantaLivePanel";
import { SantaVipLocked } from "@/features/santa-vip/SantaVipHome";

export const Route = createFileRoute("/santa-vip/live")({
  head: () => ({
    meta: [
      { title: "Santa en vivo · Santa VIP · JoyGather" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: Page,
});

function Page() {
  const { ownerId } = Route.useRouteContext();
  const role = useQuery(adminRoleQuery(ownerId));
  if (role.isPending)
    return (
      <p role="status" className="text-ivory/70">
        Cargando…
      </p>
    );
  if (role.data !== true) return <SantaVipLocked />;
  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-champagne">
          Avatar en vivo · LiveAvatar + ElevenLabs
        </p>
        <h1 className="font-display text-4xl text-ivory sm:text-5xl">Santa en vivo</h1>
        <p className="max-w-2xl text-ivory/70">
          Aquí ves y hablas con Santa directamente. Para la fiesta, ponlo en la tele desde el Cuarto
          de control.
        </p>
      </header>
      <SantaLivePanel />
    </div>
  );
}
