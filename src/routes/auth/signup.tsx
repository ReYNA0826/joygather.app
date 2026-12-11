import { publicUrl } from "@/lib/site";
import { createFileRoute } from "@tanstack/react-router";
import { validateNextSearch } from "@/lib/next-path";
import { SignupPage } from "@/features/auth/AuthPages";

export const Route = createFileRoute("/auth/signup")({
  ssr: false,
  validateSearch: validateNextSearch,
  head: () => ({
    meta: [
      { property: "og:url", content: publicUrl("/auth/signup") },
      { title: "Crear cuenta · JoyGather" },
      { name: "description", content: "Crea tu cuenta de JoyGather y prepara tus celebraciones." },
      { property: "og:title", content: "Crear cuenta · JoyGather" },
      { property: "og:description", content: "Crea tu cuenta de JoyGather y prepara tus celebraciones." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: publicUrl("/auth/signup") }],
  }),
  component: SignupPage,
});
