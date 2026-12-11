import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface AppNotification {
  id: string; kind: "rsvp" | "memory" | "celebration_updated" | "santa_drawn" | "santa_redrawn" | "santa_updated"; celebration_id: string | null; santa_group_id: string | null;
  data: { guest?: string; status?: string; title?: string; author?: string | null }; read_at: string | null; created_at: string;
}

export const notificationsQuery = () => queryOptions({
  queryKey: ["notifications"],
  queryFn: async (): Promise<AppNotification[]> => {
    const { data, error } = await supabase.from("notifications").select("id, kind, celebration_id, santa_group_id, data, read_at, created_at")
      .order("created_at", { ascending: false }).limit(100);
    if (error) throw error;
    return (data as unknown as AppNotification[]) ?? [];
  },
  refetchInterval: 60_000,
});

/** i18n key + values for a notification's sentence. */
export function notificationText(n: AppNotification): { key: string; values: Record<string, string> } {
  const title = n.data.title ?? "";
  if (n.kind === "rsvp") {
    const s = n.data.status === "yes" || n.data.status === "no" ? n.data.status : "maybe";
    return { key: `rsvp_${s}`, values: { guest: n.data.guest ?? "", title } };
  }
  if (n.kind === "memory") return { key: "memory", values: { author: n.data.author ?? "", title } };
  if (n.kind.startsWith("santa_")) return { key: n.kind, values: { title } };
  return { key: "celebration_updated", values: { title } };
}

export const unreadCount = (list: AppNotification[]) => list.filter((n) => !n.read_at).length;
