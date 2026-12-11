import { createFileRoute } from "@tanstack/react-router";
import { NewCelebrationPage } from "@/features/celebrations/NewCelebrationPage";

export const Route = createFileRoute("/app/celebrations/new")({
  head: () => ({ meta: [{ title: "Nueva celebración · JoyGather" }, { name: "robots", content: "noindex" }] }),
  component: NewCelebrationPage,
});
