import { createFileRoute } from "@tanstack/react-router";
import { MemoriesListPage } from "@/features/memories/MemoriesPages";
import { memoryAlbumsQuery } from "@/features/memories/api";

export const Route = createFileRoute("/app/memories/")({
  loader: ({ context }) => context.queryClient.ensureQueryData(memoryAlbumsQuery()),
  head: () => ({ meta: [{ title: "Recuerdos · JoyGather" }, { name: "robots", content: "noindex" }] }),
  component: MemoriesListPage,
});
