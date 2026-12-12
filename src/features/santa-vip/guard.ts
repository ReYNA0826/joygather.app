import { redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { isFullAccount } from "@/lib/auth";
import { nativePlatform } from "@/lib/native";
import { nextSearch, rememberNextPath } from "@/lib/next-path";

/**
 * Santa VIP is web only: the App Store / Google Play apps (Capacitor shell loading this same site)
 * never open it, they go back to the app home. In a browser it needs a signed-in full account;
 * the data itself stays admin-only through RLS.
 */
export async function requireSantaVipWeb(href: string) {
  if (nativePlatform()) throw redirect({ to: "/app" });
  const { data } = await supabase.auth.getUser();
  if (!data.user || !isFullAccount(data.user)) {
    rememberNextPath(href);
    throw redirect({ to: "/auth/login", search: nextSearch(href) });
  }
  return { ownerId: data.user.id };
}
