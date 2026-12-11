import { publicUrl } from "@/lib/site";
import { createFileRoute } from "@tanstack/react-router";
import { validateNextSearch } from "@/lib/next-path";
import { LoginPage } from "@/features/auth/AuthPages";

export const Route = createFileRoute("/auth/login")({
  ssr: false,
  validateSearch: validateNextSearch,
  head: () => ({
    meta: [
      { property: "og:url", content: publicUrl("/auth/login") },
      { title: "Iniciar sesión · JoyGather" },
      { name: "description", content: "Entra a tu cuenta de JoyGather." },
      { property: "og:title", content: "Iniciar sesión · JoyGather" },
      { property: "og:description", content: "Entra a tu cuenta de JoyGather." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: publicUrl("/auth/login") }],
  }),
  component: LoginPage,
});
