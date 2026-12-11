import { createFileRoute } from "@tanstack/react-router";
import { SantaJoinPage } from "@/features/santa/SantaPages";

export const Route = createFileRoute("/app/secret-santa/join/$code")({
  head: () => ({ meta: [{ title: "Unirme al Amigo Secreto · JoyGather" }, { name: "robots", content: "noindex" }, { name: "referrer", content: "no-referrer" }] }),
  component: JoinRoute,
});

function JoinRoute() {
  const { code } = Route.useParams();
  return <SantaJoinPage code={code} />;
}
