import { createFileRoute, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { clearNextPath, nextSearch, rememberNextPath } from "@/lib/next-path";
import { isFullAccount } from "@/lib/auth";
import { AppShell } from "@/features/app/AppShell";

export const Route = createFileRoute("/app")({
  ssr: false,
  beforeLoad: async ({ location }) => {
    const { data } = await supabase.auth.getUser();
    if (!data.user || !isFullAccount(data.user)) { rememberNextPath(location.href); throw redirect({ to: "/auth/login", search: nextSearch(location.href) }); }
    clearNextPath();
    return { user: { id: data.user.id, email: data.user.email ?? "" } };
  },
  head: () => ({ meta: [{ title: "Mi espacio · JoyGather" }, { name: "robots", content: "noindex" }] }),
  component: AppShell,
});
