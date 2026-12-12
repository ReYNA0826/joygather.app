import { createFileRoute, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { clearNextPath, nextSearch, rememberNextPath } from "@/lib/next-path";
import { isFullAccount } from "@/lib/auth";
import { AppShell } from "@/features/app/AppShell";
import { appJoinCode } from "@/features/santa/guest-links";

export const Route = createFileRoute("/app")({
  ssr: false,
  beforeLoad: async ({ location }) => {
    const { data } = await supabase.auth.getUser();
    if (!data.user || !isFullAccount(data.user)) {
      // Secret Santa invitations work without an account: send old /app join links to the guest form.
      const code = appJoinCode(location.pathname);
      if (code) throw redirect({ to: "/santa/join/$code", params: { code } });
      rememberNextPath(location.href);
      throw redirect({ to: "/auth/login", search: nextSearch(location.href) });
    }
    clearNextPath();
    return { user: { id: data.user.id, email: data.user.email ?? "" } };
  },
  head: () => ({
    meta: [{ title: "Mi espacio · JoyGather" }, { name: "robots", content: "noindex" }],
  }),
  component: AppShell,
});
