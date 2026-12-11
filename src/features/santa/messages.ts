import { queryOptions, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export type SentMessage = { id: string; body: string; status: "pending" | "approved" | "rejected" | "hidden"; created_at: string };
export type InboxMessage = { id: string; body: string; approved_at: string };
export type QueueItem = { id: string; group_id: string; body: string; status: "pending" | "reported"; version: number; created_at: string; reported_at: string | null };
export const MESSAGE_MAX = 1000;
export const SEND_ERRORS = ["not_participant", "invalid", "not_drawn", "empty", "too_long", "html", "pending_limit", "daily_limit", "stale"] as const;

/** Client mirror of the server text rules; the server decides. */
export function messageProblem(body: string): (typeof SEND_ERRORS)[number] | null {
  const b = body.trim();
  if (!b) return "empty";
  if (b.length > MESSAGE_MAX) return "too_long";
  if (/<\s*[A-Za-z/!?]/.test(b)) return "html";
  return null;
}

const rpc = supabase.rpc.bind(supabase) as unknown as (fn: string, args?: Record<string, unknown>) => Promise<{ data: unknown; error: { message: string } | null }>;
async function call<T>(fn: string, args?: Record<string, unknown>): Promise<T> {
  const { data, error } = await rpc(fn, args);
  if (error) throw new Error(error.message);
  return data as T;
}

export const sentQuery = (group: string) => queryOptions({ queryKey: ["santa", group, "msg-sent"], queryFn: () => call<SentMessage[]>("ss_msg_sent", { _group: group }), refetchInterval: 30_000 });
export const inboxQuery = (group: string) => queryOptions({ queryKey: ["santa", group, "msg-inbox"], queryFn: () => call<InboxMessage[]>("ss_msg_inbox", { _group: group }), refetchInterval: 30_000 });
export const amModeratorQuery = () => queryOptions({ queryKey: ["santa-mod", "me"], queryFn: () => call<boolean>("ss_am_moderator") });
export const modQueueQuery = (enabled: boolean, after: string | null) => queryOptions({ queryKey: ["santa-mod", "queue", after], enabled, queryFn: () => call<QueueItem[]>("ss_mod_queue", { _limit: 25, _before: after }) });

export function useSendMessage(group: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (v: { body: string; key: string }) => call<{ ok?: true; error?: string; duplicate?: boolean }>("ss_msg_send", { _group: group, _body: v.body, _client_key: v.key }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["santa", group, "msg-sent"] }),
  });
}
export function useReportMessage(group: string) {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (id: string) => call<string>("ss_msg_report", { _message: id }), onSuccess: () => qc.invalidateQueries({ queryKey: ["santa", group, "msg-inbox"] }) });
}
export function useModerate() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (v: { id: string; action: "approve" | "reject" | "hide"; version: number }) => call<string>("ss_mod_act", { _message: v.id, _action: v.action, _version: v.version }), onSuccess: () => qc.invalidateQueries({ queryKey: ["santa-mod", "queue"] }) });
}
