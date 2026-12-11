import { createFileRoute, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { isFullAccount } from "@/lib/auth";
import { nextSearch, rememberNextPath } from "@/lib/next-path";
import { SantaTvPage } from "@/features/santa-vip/SantaTvPage";

// The Santa VIP big screen. Same sign-in as the app; the data itself is admin-only (RLS).
export const Route = createFileRoute("/santa-tv")({
  ssr: false,
  beforeLoad: async ({ location }) => {
    const { data } = await supabase.auth.getUser();
    if (!data.user || !isFullAccount(data.user)) {
      rememberNextPath(location.href);
      throw redirect({ to: "/auth/login", search: nextSearch(location.href) });
    }
    return { ownerId: data.user.id };
  },
  head: () => ({
    meta: [
      { title: "Pantalla de Santa · JoyGather" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: Page,
});

function Page() {
  const { ownerId } = Route.useRouteContext();
  return <SantaTvPage ownerId={ownerId} />;
}
