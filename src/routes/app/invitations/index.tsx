import { createFileRoute } from "@tanstack/react-router";
import { MyInvitationsPage } from "@/features/my-invitations/MyInvitationsPage";
import { myInvitationsQuery } from "@/features/my-invitations/api";

export const Route = createFileRoute("/app/invitations/")({
  loader: ({ context }) => context.queryClient.ensureQueryData(myInvitationsQuery()),
  head: () => ({ meta: [{ title: "Mis invitaciones · JoyGather" }, { name: "robots", content: "noindex" }] }),
  component: MyInvitationsPage,
});
