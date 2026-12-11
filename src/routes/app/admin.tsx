import { createFileRoute } from "@tanstack/react-router";
import { AdminPage } from "@/features/admin/AdminPage";

export const Route = createFileRoute("/app/admin")({
  head: () => ({
    meta: [
      { title: "Administración · JoyGather" },
      { name: "description", content: "Resumen privado de administración de JoyGather." },
      { property: "og:title", content: "Administración · JoyGather" },
      { property: "og:description", content: "Resumen privado de administración de JoyGather." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminPage,
});
