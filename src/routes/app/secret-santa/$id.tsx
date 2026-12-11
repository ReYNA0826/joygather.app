import { createFileRoute } from "@tanstack/react-router";
import { SantaGroupPage } from "@/features/santa/SantaPages";

export const Route = createFileRoute("/app/secret-santa/$id")({
  head: () => ({ meta: [{ title: "Amigo Secreto · JoyGather" }, { name: "robots", content: "noindex" }] }),
  component: GroupRoute,
});

function GroupRoute() {
  const { id } = Route.useParams();
  return <SantaGroupPage id={id} />;
}
