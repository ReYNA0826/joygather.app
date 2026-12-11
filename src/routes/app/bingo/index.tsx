import { createFileRoute } from "@tanstack/react-router";
import { BingoListPage } from "@/features/bingo/BingoPages";
import { bingoGamesQuery } from "@/features/bingo/api";

export const Route = createFileRoute("/app/bingo/")({
  loader: ({ context }) => context.queryClient.ensureQueryData(bingoGamesQuery()),
  head: () => ({ meta: [
    { title: "Bingo · Mis partidas · JoyGather" },
    { name: "description", content: "Bingo navideño en vivo: cartones privados, figuras compartidas y premios verificados." },
    { property: "og:title", content: "Bingo · Mis partidas · JoyGather" },
    { property: "og:description", content: "Celebra con Bingo en vivo desde tu teléfono en JoyGather." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex, nofollow" },
  ] }),
  component: BingoListPage,
});
