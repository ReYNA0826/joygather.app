import { createFileRoute } from "@tanstack/react-router";
import { BingoHostPage } from "@/features/bingo/BingoPages";

export const Route = createFileRoute("/app/bingo/$id")({
  head: () => ({ meta: [
    { title: "Bingo · Anfitrión · JoyGather" },
    { name: "description", content: "Bingo navideño en vivo: cartones privados, figuras compartidas y premios verificados." },
    { property: "og:title", content: "Bingo · Anfitrión · JoyGather" },
    { property: "og:description", content: "Celebra con Bingo en vivo desde tu teléfono en JoyGather." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex, nofollow" },
  ] }),
  component: Page,
});
function Page() { const { id } = Route.useParams(); return <BingoHostPage id={id} />; }
