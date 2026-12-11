import { createFileRoute } from "@tanstack/react-router";
import { MemoryAlbumPage } from "@/features/memories/MemoriesPages";
import { memoryAlbumQuery } from "@/features/memories/api";

export const Route = createFileRoute("/app/memories/$id")({
  loader: ({ context, params }) => context.queryClient.ensureQueryData(memoryAlbumQuery(params.id)),
  head: () => ({ meta: [{ title: "Recuerdos · JoyGather" }, { name: "robots", content: "noindex" }] }),
  component: AlbumRoute,
});

function AlbumRoute() {
  const { id } = Route.useParams();
  return <MemoryAlbumPage id={id} />;
}
