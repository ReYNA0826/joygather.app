import { createFileRoute } from "@tanstack/react-router";
import { BingoJoinPage } from "@/features/bingo/BingoPages";

export const Route = createFileRoute("/bingo/join")({
  ssr: false,
  validateSearch: (s: Record<string, unknown>): { code?: string } => typeof s["code"] === "string" ? { code: s["code"] } : {},
  head: () => ({ meta: [
    { title: "Bingo · Unirme · JoyGather" },
    { name: "description", content: "Bingo navideño en vivo: cartones privados, figuras compartidas y premios verificados." },
    { property: "og:title", content: "Bingo · Unirme · JoyGather" },
    { property: "og:description", content: "Celebra con Bingo en vivo desde tu teléfono en JoyGather." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex, nofollow" },
  ] }),
  component: Page,
});
function Page() { const { code } = Route.useSearch(); return <BingoJoinPage initialCode={code ?? ""} />; }
