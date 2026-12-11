import { createFileRoute } from "@tanstack/react-router";
import { ElephantListPage } from "@/features/elephant/HostPages";

export const Route = createFileRoute("/app/white-elephant/")({
  head: () => ({ meta: [
    { title: "Organizar Elefante Blanco · JoyGather" },
    { name: "description", content: "Crea y organiza partidas de Elefante Blanco; tus invitados participan sin cuenta." },
    { property: "og:title", content: "Organizar Elefante Blanco · JoyGather" },
    { property: "og:description", content: "Intercambio de regalos con turnos, variantes y pantalla para TV." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex" },
  ] }),
  component: ElephantListPage,
});
