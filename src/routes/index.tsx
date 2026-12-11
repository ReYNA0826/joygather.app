import { publicUrl } from "@/lib/site";
import { createFileRoute } from "@tanstack/react-router";
import { LandingPage } from "@/features/landing/LandingPage";

const title = "JoyGather — Celebremos juntos. Recordemos para siempre.";
const description =
  "Invitaciones interactivas, amigo secreto, intercambio de regalos, juegos y recuerdos para tus celebraciones. Make every celebration magical, in Spanish and English.";

// The home route ships no og:image, so hosting can inject the project's social preview.
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { property: "og:url", content: publicUrl("/") },
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { property: "og:locale", content: "es_ES" },
      { property: "og:locale:alternate", content: "en_US" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "JoyGather — Celebrate together. Remember forever." },
      { name: "twitter:description", content: "Interactive invitations, Secret Santa, gift exchanges, games and memories, in English and Spanish." },
    ],
    links: [{ rel: "canonical", href: publicUrl("/") }],
  }),
  component: LandingPage,
});
