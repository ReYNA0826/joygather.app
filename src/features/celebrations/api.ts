import { queryOptions, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { cleanDeletedPhotos } from "@/lib/cleanup.functions";
import { refreshBilling } from "@/lib/billing.functions";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { zonedToUtc } from "@/lib/datetime";
import type { CelebrationForm, GuestForm } from "./schema";

export type Celebration = Database["public"]["Tables"]["celebrations"]["Row"];
export type Guest = Database["public"]["Tables"]["celebration_guests"]["Row"];
export type InvitationResponse = Database["public"]["Tables"]["invitation_responses"]["Row"];
export type AgendaItem = Database["public"]["Tables"]["celebration_agenda"]["Row"];
export type Task = Database["public"]["Tables"]["celebration_tasks"]["Row"];

function check<T>(res: { data: T; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data;
}
function must<T>(res: { data: T; error: { message: string } | null }): NonNullable<T> {
  const d = check(res);
  if (d === null || d === undefined) throw new Error("empty");
  return d as NonNullable<T>;
}

export const celebrationsQuery = () =>
  queryOptions({
    queryKey: ["celebrations"],
    queryFn: async () => check(await supabase.from("celebrations").select("*").order("starts_at", { ascending: true })),
  });

export const celebrationQuery = (id: string) =>
  queryOptions({
    queryKey: ["celebration", id],
    queryFn: async () => check(await supabase.from("celebrations").select("*").eq("id", id).maybeSingle()),
  });

export const guestsQuery = (celebrationId: string) =>
  queryOptions({
    queryKey: ["celebration", celebrationId, "guests"],
    queryFn: async () => {
      const guests = check(await supabase.from("celebration_guests").select("*, invitation_responses(*)").eq("celebration_id", celebrationId).order("created_at"));
      const links = check(await supabase.rpc("guest_link_status", { _celebration_id: celebrationId }));
      const byGuest = new Map((links ?? []).map((l) => [l.guest_id, l]));
      return (guests ?? []).map((g) => {
        const r = g.invitation_responses as unknown as InvitationResponse | InvitationResponse[] | null;
        const response = Array.isArray(r) ? (r[0] ?? null) : r;
        return { ...g, response, link: byGuest.get(g.id) ?? null };
      });
    },
  });
export type GuestRow = Awaited<ReturnType<NonNullable<ReturnType<typeof guestsQuery>["queryFn"]>>>[number];

export const agendaQuery = (celebrationId: string) =>
  queryOptions({
    queryKey: ["celebration", celebrationId, "agenda"],
    retry: false,
    queryFn: async () => check(await supabase.from("celebration_agenda").select("*").eq("celebration_id", celebrationId).order("sort").order("starts_at").retry(false)),
  });

export const tasksQuery = (celebrationId: string) =>
  queryOptions({
    queryKey: ["celebration", celebrationId, "tasks"],
    retry: false,
    queryFn: async () => check(await supabase.from("celebration_tasks").select("*").eq("celebration_id", celebrationId).order("created_at").retry(false)),
  });

export const cohostsQuery = (celebrationId: string) =>
  queryOptions({
    queryKey: ["celebration", celebrationId, "cohosts"],
    queryFn: async () => check(await supabase.rpc("list_cohosts", { _celebration_id: celebrationId })) ?? [],
  });

export function formToRow(v: CelebrationForm) {
  return {
    title: v.title,
    celebration_type: v.celebration_type,
    celebration_type_label: v.celebration_type === "other" ? v.celebration_type_label || null : null,
    starts_at: zonedToUtc(v.date, v.time, v.timezone).toISOString(),
    timezone: v.timezone,
    location_kind: v.location_kind,
    location_text: v.location_text || null,
    location_url: v.location_url || null,
    description: v.description || null,
    dress_code: v.dress_code || null,
    budget_amount: v.budget_amount ? Number(v.budget_amount) : null,
    budget_currency: v.budget_currency,
    expected_guests: v.expected_guests ? Number(v.expected_guests) : null,
    privacy: v.privacy,
  };
}

export function useCreateCelebration(ownerId: string) {
  const qc = useQueryClient();
  const refresh = useServerFn(refreshBilling);
  return useMutation({
    mutationFn: async (v: CelebrationForm) => { await refresh({ data: {} }); return must(await supabase.from("celebrations").insert({ ...formToRow(v), owner_id: ownerId }).select("id").single()); },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["celebrations"] }),
  });
}

export function useUpdateCelebration(id: string) {
  const qc = useQueryClient();
  const refresh = useServerFn(refreshBilling);
  return useMutation({
    mutationFn: async (v: CelebrationForm) => { await refresh({ data: {} }); return check(await supabase.from("celebrations").update(formToRow(v)).eq("id", id).select("id").single()); },
    onSuccess: () => { void qc.invalidateQueries({ queryKey: ["celebrations"] }); void qc.invalidateQueries({ queryKey: ["celebration", id] }); },
  });
}

export function useDeleteCelebration(id: string) {
  const qc = useQueryClient();
  const clean = useServerFn(cleanDeletedPhotos);
  return useMutation({
    mutationFn: async () => { check(await supabase.from("celebrations").delete().eq("id", id).select("id").single()); await clean().catch(() => undefined); },
    onSuccess: () => { qc.removeQueries({ queryKey: ["celebration", id] }); void qc.invalidateQueries({ queryKey: ["celebrations"] }); },
  });
}

/** Generic helper for host-side writes that refresh one celebration's sub-list. */
function useCelebrationWrite<A>(celebrationId: string, sub: string, fn: (a: A) => Promise<unknown>) {
  const qc = useQueryClient();
  return useMutation({ mutationFn: fn, onSuccess: () => qc.invalidateQueries({ queryKey: ["celebration", celebrationId, sub] }) });
}

const guestRow = (v: GuestForm) => ({ name: v.name, email: v.email || null, phone: v.phone || null, plus_ones_allowed: Number(v.plus_ones_allowed) });

export const useSaveGuest = (cid: string) =>
  useCelebrationWrite(cid, "guests", async ({ id, values }: { id?: string | undefined; values: GuestForm }) => {
    if (id) return check(await supabase.from("celebration_guests").update(guestRow(values)).eq("id", id).select("id").single());
    return check(await supabase.from("celebration_guests").insert({ ...guestRow(values), celebration_id: cid }).select("id").single());
  });
export const useDeleteGuest = (cid: string) =>
  useCelebrationWrite(cid, "guests", async (id: string) => check(await supabase.from("celebration_guests").delete().eq("id", id)));
/** Returns the raw token once; only its hash is stored. */
export const useCreateGuestLink = (cid: string) =>
  useCelebrationWrite(cid, "guests", async (guestId: string) => check(await supabase.rpc("create_guest_link", { _guest_id: guestId })) as string);
export const useRevokeGuestLink = (cid: string) =>
  useCelebrationWrite(cid, "guests", async (guestId: string) => check(await supabase.rpc("revoke_guest_link", { _guest_id: guestId })));

export const useSaveAgenda = (cid: string) =>
  useCelebrationWrite(cid, "agenda", async (v: { title: string; description: string | null; starts_at: string | null; sort: number }) =>
    check(await supabase.from("celebration_agenda").insert({ ...v, celebration_id: cid })));
export const useDeleteAgenda = (cid: string) =>
  useCelebrationWrite(cid, "agenda", async (id: string) => check(await supabase.from("celebration_agenda").delete().eq("id", id).select("id").single()));

export const useAddTask = (cid: string) =>
  useCelebrationWrite(cid, "tasks", async (v: { title: string; assignee_guest_id: string | null }) =>
    check(await supabase.from("celebration_tasks").insert({ ...v, celebration_id: cid })));
export const useUpdateTask = (cid: string) =>
  useCelebrationWrite(cid, "tasks", async ({ id, ...patch }: { id: string; done?: boolean; assignee_guest_id?: string | null }) =>
    check(await supabase.from("celebration_tasks").update(patch).eq("id", id).select("id").single()));
export const useDeleteTask = (cid: string) =>
  useCelebrationWrite(cid, "tasks", async (id: string) => check(await supabase.from("celebration_tasks").delete().eq("id", id).select("id").single()));

export const useAddCohost = (cid: string) =>
  useCelebrationWrite(cid, "cohosts", async (email: string) => check(await supabase.rpc("add_cohost", { _celebration_id: cid, _email: email })) as string);
export const useRemoveCohost = (cid: string) =>
  useCelebrationWrite(cid, "cohosts", async (userId: string) => check(await supabase.from("celebration_members").delete().eq("celebration_id", cid).eq("user_id", userId)));

