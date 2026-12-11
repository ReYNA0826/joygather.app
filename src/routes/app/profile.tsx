import { createFileRoute } from "@tanstack/react-router";
import { ProfilePage } from "@/features/app/AccountPages";

export const Route = createFileRoute("/app/profile")({
  head: () => ({ meta: [{ title: "Perfil · JoyGather" }, { name: "robots", content: "noindex" }] }),
  component: ProfilePage,
});
