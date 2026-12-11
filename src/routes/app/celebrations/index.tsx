import { createFileRoute } from "@tanstack/react-router";
import { CelebrationsListPage } from "@/features/celebrations/CelebrationsListPage";

export const Route = createFileRoute("/app/celebrations/")({
  head: () => ({ meta: [{ title: "Celebraciones · JoyGather" }, { name: "robots", content: "noindex" }] }),
  component: CelebrationsListPage,
});
