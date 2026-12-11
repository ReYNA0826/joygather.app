import { createFileRoute } from "@tanstack/react-router";
import { GamesHubPage } from "@/features/games/GamesHubPage";

export const Route = createFileRoute("/app/games")({
  head: () => ({ meta: [
    { title: "Juegos en vivo · JoyGather" },
    { name: "description", content: "Elefante Blanco, Amigo Secreto, Trivia, Bingo, Ruleta, Votaciones y Party TV en JoyGather." },
    { property: "og:title", content: "Juegos en vivo · JoyGather" },
    { property: "og:description", content: "Reúne a tus invitados para jugar desde sus teléfonos." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex" },
  ] }),
  component: GamesHubPage,
});
