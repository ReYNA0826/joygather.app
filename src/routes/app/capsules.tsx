import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { CapsulesPage } from "@/features/traditions/TraditionsPages";
import { spacesQuery } from "@/features/traditions/api";

export const Route = createFileRoute("/app/capsules")({
  validateSearch: z.object({ c: z.string().optional().catch(undefined) }),
  loader: ({ context }) => context.queryClient.ensureQueryData(spacesQuery()),
  head: () => ({ meta: [{ title: "JoyGather" }, { name: "robots", content: "noindex" }] }),
  component: Page,
});

function Page() {
  const { c } = Route.useSearch();
  return <CapsulesPage cid={c} />;
}
