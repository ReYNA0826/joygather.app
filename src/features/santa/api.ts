import { queryOptions, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { isAmount, toUtc, type GroupForm, type WishForm, type DrawResult } from "./schema";

export type Group = Database["public"]["Tables"]["ss_groups"]["Row"];
export type Participant = Database["public"]["Tables"]["ss_participants"]["Row"];
export type Exclusion = Database["public"]["Tables"]["ss_exclusions"]["Row"];
export type Wish = Database["public"]["Tables"]["ss_wishlist_items"]["Row"];

function check<T>(res: { data: T; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data;
}

export const groupsQuery = () => queryOptions({
  queryKey: ["santa"],
  queryFn: async () => check(await supabase.from("ss_groups").select("*").order("created_at", { ascending: false })) ?? [],
});
export const groupQuery = (id: string) => queryOptions({
  queryKey: ["santa", id],
  queryFn: async () => check(await supabase.from("ss_groups").select("*").eq("id", id).maybeSingle()),
});
export const participantsQuery = (id: string) => queryOptions({
  queryKey: ["santa", id, "participants"],
  queryFn: async () => check(await supabase.from("ss_participants").select("*").eq("group_id", id).order("created_at")) ?? [],
});
export const exclusionsQuery = (id: string) => queryOptions({
  queryKey: ["santa", id, "exclusions"],
  queryFn: async () => check(await supabase.from("ss_exclusions").select("*").eq("group_id", id)) ?? [],
});
/** Only returns a row for the giver (row-level security); null before the draw or for the organizer. */
export const myAssignmentQuery = (id: string) => queryOptions({
  queryKey: ["santa", id, "assignment"],
  queryFn: async () => {
    const a = check(await supabase.from("ss_assignments").select("receiver_id").eq("group_id", id).maybeSingle());
    if (!a) return null;
    const r = check(await supabase.from("ss_participants").select("id, display_name").eq("id", a.receiver_id).single());
    return r ? { receiverId: r.id, receiverName: r.display_name } : null;
  },
});
export const wishlistQuery = (participantId: string) => queryOptions({
  queryKey: ["santa-wishlist", participantId],
  retry: false,
  queryFn: async () => check(await supabase.from("ss_wishlist_items").select("*").eq("participant_id", participantId).order("created_at").retry(false)) ?? [],
});
/** Organizer only: {participantId: private link token} for participants who joined without an account. */
export const guestLinksQuery = (id: string) => queryOptions({
  queryKey: ["santa", id, "guest-links"],
  queryFn: async () => (check(await supabase.rpc("ss_guest_links", { _group: id })) ?? {}) as Record<string, string>,
});
/** Organizer only: {participantId: when they first opened the current draw}. Says who has looked, never whom they got. */
export const seenQuery = (id: string) => queryOptions({
  queryKey: ["santa", id, "seen"],
  queryFn: async () => (check(await supabase.rpc("ss_seen_status", { _group: id })) ?? {}) as Record<string, string>,
});
/** Records that the signed-in participant opened their own draw; a failure must never block the reveal. */
export function markSeen(groupId: string) {
  void supabase.rpc("ss_mark_seen", { _group: groupId }).then(() => undefined, () => undefined);
}
export const summaryQuery = (id: string) => queryOptions({
  queryKey: ["santa", id, "summary"],
  queryFn: async () => check(await supabase.rpc("ss_draw_summary", { _group: id })) as { participants: number; assigned: number } | null,
});

export function groupRow(v: GroupForm) {
  return {
    name: v.name,
    celebration_id: v.celebration_id || null,
    budget_min: v.budget_min ? Number(v.budget_min) : null,
    budget_max: isAmount(v.budget_max) ? Number(v.budget_max) : null,
    budget_max_note: v.budget_max.trim() && !isAmount(v.budget_max) ? v.budget_max.trim() : null,
    currency: v.currency,
    exchange_at: toUtc(v.exchange_date, v.exchange_time, v.timezone, "12:00")?.toISOString() ?? null,
    signup_deadline: toUtc(v.deadline_date, v.deadline_time, v.timezone, "23:59")?.toISOString() ?? null,
    timezone: v.timezone,
  };
}

export function useCreateGroup(ownerId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (v: GroupForm) => check(await supabase.from("ss_groups").insert({ ...groupRow(v), owner_id: ownerId }).select("id").single()),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["santa"] }),
  });
}
export function useUpdateGroup(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (v: GroupForm) => check(await supabase.from("ss_groups").update(groupRow(v)).eq("id", id).select("id").single()),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["santa"] }),
  });
}
export function useDeleteGroup(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => { check(await supabase.from("ss_groups").delete().eq("id", id).select("id").single()); },
    onSuccess: () => { qc.removeQueries({ queryKey: ["santa", id] }); void qc.invalidateQueries({ queryKey: ["santa"] }); },
  });
}
function useGroupWrite<A>(id: string, fn: (a: A) => Promise<unknown>) {
  const qc = useQueryClient();
  return useMutation({ mutationFn: fn, onSuccess: () => qc.invalidateQueries({ queryKey: ["santa", id] }) });
}
export const useRemoveParticipant = (id: string) =>
  useGroupWrite(id, async (pid: string) => check(await supabase.from("ss_participants").delete().eq("id", pid).select("id").single()));
export const useAddExclusion = (id: string) =>
  useGroupWrite(id, async ({ a, b }: { a: string; b: string }) => check(await supabase.from("ss_exclusions").insert({ group_id: id, a_id: a, b_id: b })));
export const useRemoveExclusion = (id: string) =>
  useGroupWrite(id, async (eid: string) => check(await supabase.from("ss_exclusions").delete().eq("id", eid)));
export const useCheckDraw = (id: string) =>
  useMutation({ mutationFn: async () => check(await supabase.rpc("ss_check_draw", { _group: id })) as DrawResult });
export const useRunDraw = (id: string) =>
  useGroupWrite(id, async () => check(await supabase.rpc("ss_run_draw", { _group: id })) as DrawResult);
export function useJoin() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ code, name }: { code: string; name: string }) => check(await supabase.rpc("ss_join", { _code: code, _display_name: name })) as string,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["santa"] }),
  });
}
function useWishWrite<A>(pid: string, fn: (a: A) => Promise<unknown>) {
  const qc = useQueryClient();
  return useMutation({ mutationFn: fn, onSuccess: () => qc.invalidateQueries({ queryKey: ["santa-wishlist", pid] }) });
}
export const useAddWish = (pid: string) =>
  useWishWrite(pid, async (v: WishForm) => check(await supabase.from("ss_wishlist_items").insert({ participant_id: pid, title: v.title, url: v.url || null, note: v.note || null })));
export const useDeleteWish = (pid: string) =>
  useWishWrite(pid, async (wid: string) => check(await supabase.from("ss_wishlist_items").delete().eq("id", wid).select("id").single()));
export const useReopenGroup = (id: string) =>
  useGroupWrite(id, async () => check(await supabase.rpc("ss_reopen", { _group: id })) as string);
