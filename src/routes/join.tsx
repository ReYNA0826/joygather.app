import { publicUrl } from "@/lib/site";
import { createFileRoute } from "@tanstack/react-router";
import { JoinPage } from "@/features/join/JoinPage";

export const Route = createFileRoute("/join")({
  // Match the existing public game join routes: lookups and device seats are browser-only.
  ssr: false,
  head: () => ({
    meta: [
      { property: "og:url", content: publicUrl("/join") },
      { title: "Unirme a una fiesta · JoyGather" },
      {
        name: "description",
        content:
          "Entra a Elefante Blanco, Trivia, Bingo, Ruleta o Votaciones con el código de tu anfitrión, sin crear una cuenta.",
      },
      { property: "og:title", content: "Unirme a una fiesta · JoyGather" },
      {
        property: "og:description",
        content:
          "Entra a los juegos de JoyGather con el código de tu anfitrión, sin crear una cuenta.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: publicUrl("/join") }],
  }),
  component: JoinPage,
});
