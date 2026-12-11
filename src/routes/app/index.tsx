import { createFileRoute, redirect } from "@tanstack/react-router";
import { isEnabled } from "@/lib/flags";
import { shouldWelcome } from "@/features/welcome/welcome-gate";
import { DashboardPage } from "@/features/app/DashboardPage";

export const Route = createFileRoute("/app/")({
  // Right after signing in, Jolly welcomes the user once and helps them pick where to go.
  beforeLoad: ({ context }) => {
    if (isEnabled("jolly_welcome") && shouldWelcome(context.user.id))
      throw redirect({ to: "/app/welcome", replace: true });
  },
  head: () => ({
    meta: [
      { title: "Inicio · Celebremos juntos · JoyGather" },
      {
        name: "description",
        content:
          "Tu espacio para crear celebraciones, compartir invitaciones y reunir a tu gente con JoyGather.",
      },
      { property: "og:title", content: "Inicio · Celebremos juntos · JoyGather" },
      {
        property: "og:description",
        content: "Celebraciones, juegos y recuerdos en tu espacio personal.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: DashboardPage,
});
