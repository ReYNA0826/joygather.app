import { queryOptions, useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";

const playerSchema = z.object({ id: z.string(), name: z.string(), rank: z.number().int().positive().nullable() });
export const snapshotSchema = z.object({
  id: z.string(), name: z.string(), status: z.enum(["lobby", "playing", "finished"]), version: z.number().int(),
  deck_size: z.number().int(), drawn: z.array(z.number().int().min(0).max(39)),
  join_code: z.string().nullable(), screen_code: z.string().nullable(), players: z.array(playerSchema),
  me: playerSchema.extend({ card: z.array(z.number().int().min(-1).max(39)).length(25), marks: z.array(z.number().int().min(0).max(24)) }).nullable(),
});
export type BingoSnapshot = z.infer<typeof snapshotSchema>;
export function saveSeat(id: string, token: string) { try { localStorage.setItem(`jg-bg-seat:${id}`, token); return true; } catch { return false; } }
export function readSeat(id: string): string | null { try { return localStorage.getItem(`jg-bg-seat:${id}`); } catch { return null; } }
function unwrap<T>(res: { data: unknown; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data as T;
}
function polled(key: unknown[], fn: () => Promise<unknown>, enabled = true) {
  return { queryKey: key, enabled, retry: 1, refetchInterval: 1500, refetchIntervalInBackground: false,
    queryFn: async () => { const data = await fn(); return data == null ? null : snapshotSchema.parse(data); } };
}
export const useHostState = (id: string) => useQuery(polled(["bg-host", id], async () => unwrap(await supabase.rpc("bg_host_state", { _game: id }))));
export const usePlayerState = (token: string | null) => useQuery(polled(["bg-player", token], async () => unwrap(await supabase.rpc("bg_state", { _token: token ?? "" })), token != null));
export const useScreenState = (code: string) => useQuery(polled(["bg-screen", code], async () => unwrap(await supabase.rpc("bg_screen", { _code: code }))));
export const bingoGamesQuery = () => queryOptions({ queryKey: ["bg-games"], queryFn: async () => {
  const { data, error } = await supabase.from("bg_games").select("id,name,status,join_code").order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return data ?? [];
} });
export const createBingo = async (name: string) => unwrap<string>(await supabase.rpc("bg_create_game", { _name: name }));
export async function deleteBingo(id: string) { const { error } = await supabase.from("bg_games").delete().eq("id", id); if (error) throw new Error(error.message); }
export const hostStep = async (id: string, action: "start" | "draw" | "end", version: number) => unwrap<string>(await supabase.rpc("bg_host_step", { _game: id, _action: action, _version: version }));
export const joinBingo = async (code: string, name: string) => unwrap<{ game_id?: string; token?: string; error?: string }>(await supabase.rpc("bg_join", { _code: code, _name: name }));
export const lookupBingo = async (code: string) => unwrap<{ id: string } | null>(await supabase.rpc("bg_lookup", { _code: code }));
export const markCell = async (token: string, cell: number) => unwrap<string>(await supabase.rpc("bg_mark", { _token: token, _cell: cell }));
export const claimBingo = async (token: string) => unwrap<string>(await supabase.rpc("bg_claim", { _token: token }));
