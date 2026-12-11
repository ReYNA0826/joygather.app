import { createFileRoute } from "@tanstack/react-router";
import { BingoScreenPage } from "@/features/bingo/BingoPages";

export const Route = createFileRoute("/bingo/screen/$code")({
  ssr: false,
  head: () => ({ meta: [
    { title: "Bingo · Pantalla grande · JoyGather" },
    { name: "description", content: "Bingo navideño en vivo: cartones privados, figuras compartidas y premios verificados." },
    { property: "og:title", content: "Bingo · Pantalla grande · JoyGather" },
    { property: "og:description", content: "Celebra con Bingo en vivo desde tu teléfono en JoyGather." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex, nofollow" },
  ] }),
  component: Page,
});
function Page() { const { code } = Route.useParams(); return <BingoScreenPage code={code} />; }
