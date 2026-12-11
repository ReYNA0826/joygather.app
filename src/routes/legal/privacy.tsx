import { publicUrl } from "@/lib/site";
import { createFileRoute } from "@tanstack/react-router";
import { LegalPage } from "@/features/legal/LegalPage";
import esLegal from "@/locales/es/legal.json";

export const Route = createFileRoute("/legal/privacy")({
  head: () => ({
    meta: [
      { property: "og:url", content: publicUrl("/legal/privacy") },
      { title: "Política de privacidad · JoyGather" },
      { name: "description", content: esLegal.privacy.description },
      { property: "og:title", content: "Política de privacidad · JoyGather" },
      { property: "og:description", content: esLegal.privacy.description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: publicUrl("/legal/privacy") }],
  }),
  component: () => <LegalPage page="privacy" />,
});
