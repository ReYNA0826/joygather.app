import { createFileRoute } from "@tanstack/react-router";
import { JollyWelcomePage } from "@/features/welcome/JollyWelcomePage";

export const Route = createFileRoute("/app/welcome")({
  head: () => ({
    meta: [{ title: "Bienvenida · JoyGather" }, { name: "robots", content: "noindex" }],
  }),
  component: JollyWelcomePage,
});
