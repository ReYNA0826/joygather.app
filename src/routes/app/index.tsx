import { createFileRoute } from "@tanstack/react-router";
import { DashboardPage } from "@/features/app/DashboardPage";

export const Route = createFileRoute("/app/")({
  head: () => ({ meta: [
    { title: "Inicio · Celebremos juntos · JoyGather" },
    { name: "description", content: "Tu espacio para crear celebraciones, compartir invitaciones y reunir a tu gente con JoyGather." },
    { property: "og:title", content: "Inicio · Celebremos juntos · JoyGather" },
    { property: "og:description", content: "Celebraciones, juegos y recuerdos en tu espacio personal." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex" },
  ] }),
  component: DashboardPage,
});
