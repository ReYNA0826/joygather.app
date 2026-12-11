import { createFileRoute } from "@tanstack/react-router";
import { SettingsPage } from "@/features/app/AccountPages";

export const Route = createFileRoute("/app/settings")({
  head: () => ({ meta: [{ title: "Ajustes · JoyGather" }, { name: "robots", content: "noindex" }] }),
  component: SettingsPage,
});
