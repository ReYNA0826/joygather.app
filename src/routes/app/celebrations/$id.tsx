import { createFileRoute } from "@tanstack/react-router";
import { CelebrationDetailPage, DETAIL_TABS, type DetailTab } from "@/features/celebrations/CelebrationDetailPage";

export const Route = createFileRoute("/app/celebrations/$id")({
  validateSearch: (search: Record<string, unknown>): { tab?: DetailTab } => {
    const tab = search["tab"];
    return DETAIL_TABS.includes(tab as DetailTab) && tab !== "overview" ? { tab: tab as DetailTab } : {};
  },
  head: () => ({ meta: [
    { title: "Celebración y agenda personalizada · JoyGather" },
    { name: "description", content: "Organiza tu celebración, invitados y actividades con un itinerario personalizado en JoyGather." },
    { property: "og:title", content: "Celebración y agenda personalizada · JoyGather" },
    { property: "og:description", content: "Invitados, juegos y actividades para celebrar juntos en JoyGather." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex" },
  ] }),
  component: DetailRoute,
});

function DetailRoute() {
  const { id } = Route.useParams();
  const { tab } = Route.useSearch();
  const navigate = Route.useNavigate();
  return (
    <CelebrationDetailPage id={id} tab={tab ?? "overview"}
      onTab={(next) => void navigate({ search: next === "overview" ? {} : { tab: next }, replace: true })} />
  );
}
