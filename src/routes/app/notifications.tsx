import { createFileRoute } from "@tanstack/react-router";
import { NotificationsPage } from "@/features/notifications/NotificationsPage";
import { notificationsQuery } from "@/features/notifications/api";

export const Route = createFileRoute("/app/notifications")({
  loader: ({ context }) => context.queryClient.ensureQueryData(notificationsQuery()),
  head: () => ({ meta: [{ title: "Notificaciones · JoyGather" }, { name: "robots", content: "noindex" }] }),
  component: NotificationsPage,
});
