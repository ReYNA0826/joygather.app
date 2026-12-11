import { queryOptions } from "@tanstack/react-query";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";

const space = z.object({ id: z.string(), title: z.string(), timezone: z.string(), is_host: z.boolean() });
export type Space = z.infer<typeof space>;
const wish = z.object({ id: z.string(), kind: z.enum(["wish", "thanks"]), message: z.string(), author: z.string().nullable(), mine: z.boolean(), created_at: z.string() });
export type Wish = z.infer<typeof wish>;
const capsule = z.object({ id: z.string(), title: z.string(), opens_at: z.string(), locked: z.boolean(), count: z.number(), my_count: z.number(),
  entries: z.array(z.object({ id: z.string(), message: z.string(), author: z.string().nullable() })).nullable() });
export type Capsule = z.infer<typeof capsule>;
const door = z.object({ day: z.number().int().min(1).max(24), configured: z.boolean(), available: z.boolean(), opened: z.boolean(), title: z.string().nullable(), message: z.string().nullable() });
export type Door = z.infer<typeof door>;
const advent = z.object({ id: z.string(), title: z.string(), year: z.number(), timezone: z.string(), doors: z.array(door).length(24) });
export type Advent = z.infer<typeof advent>;

function data(res: { data: unknown; error: { message: string } | null }) { if (res.error) throw new Error(res.error.message); return res.data; }
const isId = (id: string) => /^[0-9a-f-]{36}$/i.test(id);

export const spacesQuery = () => queryOptions({ queryKey: ["jg-spaces"], queryFn: async () => z.array(space).parse(data(await supabase.rpc("jg_spaces"))) });
export const treeQuery = (cid: string) => queryOptions({ queryKey: ["jg-tree", cid], enabled: isId(cid), refetchInterval: 20_000,
  queryFn: async () => z.array(wish).nullable().parse(data(await supabase.rpc("jg_tree", { _cid: cid }))) });
export const capsulesQuery = (cid: string) => queryOptions({ queryKey: ["jg-capsules", cid], enabled: isId(cid), refetchInterval: 30_000,
  queryFn: async () => z.array(capsule).nullable().parse(data(await supabase.rpc("jg_capsule_state", { _cid: cid }))) });
export const adventQuery = (cid: string) => queryOptions({ queryKey: ["jg-advent", cid], enabled: isId(cid),
  queryFn: async () => advent.nullable().parse(data(await supabase.rpc("jg_advent_state", { _cid: cid }))) });

export async function addWish(cid: string, userId: string, kind: "wish" | "thanks", message: string) {
  const { error } = await supabase.from("jg_wishes").insert({ celebration_id: cid, author_id: userId, kind, message: message.trim() });
  if (error) throw new Error(error.message);
}
export async function deleteWish(id: string) { const { error } = await supabase.from("jg_wishes").delete().eq("id", id); if (error) throw new Error(error.message); }
export const createCapsule = async (cid: string, title: string, opensAt: Date) => data(await supabase.rpc("jg_capsule_create", { _cid: cid, _title: title.trim(), _opens_at: opensAt.toISOString() }));
export const addCapsuleEntry = async (capsuleId: string, message: string) => data(await supabase.rpc("jg_capsule_add", { _capsule: capsuleId, _message: message.trim() }));
export async function deleteCapsule(id: string) { const { error } = await supabase.from("jg_capsules").delete().eq("id", id); if (error) throw new Error(error.message); }
export const createAdvent = async (cid: string, title: string, year: number) => data(await supabase.rpc("jg_advent_create", { _cid: cid, _title: title.trim(), _year: year }));
export const saveDoor = async (calendar: string, day: number, title: string, message: string) => data(await supabase.rpc("jg_advent_save", { _calendar: calendar, _day: day, _title: title.trim(), _message: message.trim() })) as string;
export const openDoor = async (calendar: string, day: number) => data(await supabase.rpc("jg_advent_open", { _calendar: calendar, _day: day })) as { error?: string };
export async function deleteAdvent(id: string) { const { error } = await supabase.from("jg_advent_calendars").delete().eq("id", id); if (error) throw new Error(error.message); }
