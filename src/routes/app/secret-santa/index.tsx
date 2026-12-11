import { createFileRoute } from "@tanstack/react-router";
import { SantaListPage } from "@/features/santa/SantaPages";

export const Route = createFileRoute("/app/secret-santa/")({
  head: () => ({ meta: [{ title: "Amigo Secreto · JoyGather" }, { name: "robots", content: "noindex" }] }),
  component: SantaListPage,
});
