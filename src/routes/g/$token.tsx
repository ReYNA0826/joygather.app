import { createFileRoute } from "@tanstack/react-router";
import { GroupInvitePage } from "@/features/invite/GroupInvitePage";

export const Route = createFileRoute("/g/$token")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Estás invitado · JoyGather" },
      { name: "robots", content: "noindex, nofollow" },
      { name: "referrer", content: "no-referrer" },
    ],
  }),
  component: GroupInviteRoute,
});

function GroupInviteRoute() {
  const { token } = Route.useParams();
  return <GroupInvitePage token={token} />;
}
