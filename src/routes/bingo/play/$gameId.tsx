import { createFileRoute } from "@tanstack/react-router";
import { BingoPlayPage } from "@/features/bingo/BingoPages";

export const Route = createFileRoute("/bingo/play/$gameId")({
  ssr: false,
  head: () => ({ meta: [
    { title: "Bingo · Mi cartón · JoyGather" },
    { name: "description", content: "Bingo navideño en vivo: cartones privados, figuras compartidas y premios verificados." },
    { property: "og:title", content: "Bingo · Mi cartón · JoyGather" },
    { property: "og:description", content: "Celebra con Bingo en vivo desde tu teléfono en JoyGather." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex, nofollow" },
  ] }),
  component: Page,
});
function Page() { const { gameId } = Route.useParams(); return <BingoPlayPage gameId={gameId} />; }
