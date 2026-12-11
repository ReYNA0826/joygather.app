import { publicUrl } from "@/lib/site";
import { createFileRoute } from "@tanstack/react-router";
import { ResetPage } from "@/features/auth/AuthPages";

export const Route = createFileRoute("/auth/reset")({
  ssr: false,
  head: () => ({
    meta: [
      { property: "og:url", content: publicUrl("/auth/reset") },
      { title: "Restablecer contraseña · JoyGather" },
      { name: "description", content: "Recupera el acceso a tu cuenta de JoyGather." },
      { property: "og:title", content: "Restablecer contraseña · JoyGather" },
      { property: "og:description", content: "Recupera el acceso a tu cuenta de JoyGather." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
    links: [{ rel: "canonical", href: publicUrl("/auth/reset") }],
  }),
  component: ResetPage,
});
