import { publicUrl } from "@/lib/site";
import { createFileRoute } from "@tanstack/react-router";
import { DownloadPage } from "@/features/download/DownloadPage";

export const Route = createFileRoute("/descargar")({
  head: () => ({
    meta: [
      { property: "og:url", content: publicUrl("/descargar") },
      { title: "Descarga JoyGather" },
      {
        name: "description",
        content: "Descarga JoyGather gratis: invitaciones, Amigo Secreto, juegos y Party TV para tus celebraciones.",
      },
      { property: "og:title", content: "Descarga JoyGather" },
      {
        property: "og:description",
        content: "Invitaciones, Amigo Secreto, juegos y Party TV en una sola app. Gratis en la App Store.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: publicUrl("/descargar") }],
  }),
  component: DownloadPage,
});
