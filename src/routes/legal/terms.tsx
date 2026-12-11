import { publicUrl } from "@/lib/site";
import { createFileRoute } from "@tanstack/react-router";
import { LegalPage } from "@/features/legal/LegalPage";
import esLegal from "@/locales/es/legal.json";

export const Route = createFileRoute("/legal/terms")({
  head: () => ({
    meta: [
      { property: "og:url", content: publicUrl("/legal/terms") },
      { title: "Términos del servicio · JoyGather" },
      { name: "description", content: esLegal.terms.description },
      { property: "og:title", content: "Términos del servicio · JoyGather" },
      { property: "og:description", content: esLegal.terms.description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: publicUrl("/legal/terms") }],
  }),
  component: () => <LegalPage page="terms" />,
});
