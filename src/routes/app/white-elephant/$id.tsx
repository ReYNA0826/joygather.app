import { createFileRoute } from "@tanstack/react-router";
import { ElephantHostPage } from "@/features/elephant/HostPages";

export const Route = createFileRoute("/app/white-elephant/$id")({
  head: () => ({ meta: [{ title: "Elefante Blanco · Anfitrión · JoyGather" }, { name: "description", content: "Control privado de tu partida de Elefante Blanco y sus variantes." }, { property: "og:title", content: "Elefante Blanco · Anfitrión · JoyGather" }, { property: "og:description", content: "Control privado de la partida y sus variantes." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" }] }),
  component: HostRoute,
});

function HostRoute() {
  const { id } = Route.useParams();
  return <ElephantHostPage id={id} />;
}
