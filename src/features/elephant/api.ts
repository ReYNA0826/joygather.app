import { queryOptions, useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { WeSnapshot } from "./rules";

export const POLL_MS = 1500;
const SEAT_KEY = (gameId: string) => `jg-we-seat:${gameId}`;

/** The private seat key lives only on this device; the server stores just its hash. */
export function saveSeat(gameId: string, token: string) { try { localStorage.setItem(SEAT_KEY(gameId), token); } catch { /* blocked */ } }
export function readSeat(gameId: string): string | null { try { return localStorage.getItem(SEAT_KEY(gameId)); } catch { return null; } }
export function forgetSeat(gameId: string) { try { localStorage.removeItem(SEAT_KEY(gameId)); } catch { /* blocked */ } }

function unwrap<T>(res: { data: unknown; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data as T;
}

/** Keeps a snapshot fresh by polling; also computes the server clock offset. */
function usePolled(key: unknown[], fn: () => Promise<WeSnapshot | null>, enabled = true) {
  return useQuery({
    queryKey: key, enabled, retry: 1, refetchInterval: POLL_MS, refetchIntervalInBackground: false, refetchOnWindowFocus: true,
    queryFn: async () => {
      const sent = Date.now();
      const snap = await fn();
      if (!snap) return null;
      const mid = (sent + Date.now()) / 2;
      return { ...snap, offset: new Date(snap.server_now).getTime() - mid };
    },
  });
}
export type LiveSnapshot = WeSnapshot & { offset: number };

export const usePlayerState = (token: string | null) =>
  usePolled(["we-player", token], async () => unwrap<WeSnapshot | null>(await supabase.rpc("we_state", { _token: token ?? "" })), token != null);
export const useHostState = (gameId: string) =>
  usePolled(["we-host", gameId], async () => unwrap<WeSnapshot | null>(await supabase.rpc("we_host_state", { _game: gameId })));
export const useScreenState = (code: string) =>
  usePolled(["we-screen", code], async () => unwrap<WeSnapshot | null>(await supabase.rpc("we_screen", { _code: code })));

export const gamesQuery = () => queryOptions({
  queryKey: ["we-games"],
  queryFn: async () => unwrap<{ id: string; name: string; status: string; join_code: string; created_at: string; gift_count: number }[]>(
    await supabase.from("we_games").select("id, name, status, join_code, created_at, gift_count").order("created_at", { ascending: false })) ?? [],
});

export interface CreateInput {
  name: string; budget_min: number | null; budget_max: number | null; currency: string; max_players: number;
  gift_count: number; max_steals: number; turn_seconds: number; final_swap: boolean; order_mode: "random" | "manual";
}
export async function createGame(v: CreateInput): Promise<string> {
  return unwrap<string>(await supabase.rpc("we_create_game", {
    _name: v.name, _budget_min: v.budget_min as number, _budget_max: v.budget_max as number, _currency: v.currency, _max_players: v.max_players,
    _gift_count: v.gift_count, _max_steals: v.max_steals, _turn_seconds: v.turn_seconds, _final_swap: v.final_swap, _order_mode: v.order_mode,
  }));
}

export type HostAction = "we_start" | "we_pause" | "we_resume" | "we_end";
export async function hostAction(fn: HostAction, gameId: string): Promise<string> {
  return unwrap<string>(await supabase.rpc(fn, { _game: gameId }));
}
export async function hostSkip(gameId: string, version: number) { return unwrap<string>(await supabase.rpc("we_skip", { _game: gameId, _version: version })); }
export async function hostSetOrder(gameId: string, ids: string[]) { return unwrap<string>(await supabase.rpc("we_set_order", { _game: gameId, _players: ids })); }
export async function hostRemove(gameId: string, playerId: string) { return unwrap<string>(await supabase.rpc("we_remove_player", { _game: gameId, _player: playerId })); }
export async function hostSeatLink(gameId: string, playerId: string) { return unwrap<string | null>(await supabase.rpc("we_new_seat_link", { _game: gameId, _player: playerId })); }

export async function lookupGame(code: string) {
  return unwrap<{ id: string; name: string; status: string; players: number; max_players: number } | null>(await supabase.rpc("we_lookup", { _code: code }));
}
export async function joinGame(code: string, name: string) {
  return unwrap<{ game_id?: string; player_id?: string; token?: string; error?: string }>(await supabase.rpc("we_join", { _code: code, _name: name }));
}
export async function playerMove(kind: "open" | "steal" | "final", token: string, giftId: string | null, version: number): Promise<string> {
  const fn = kind === "open" ? "we_open" : kind === "steal" ? "we_steal" : "we_final_swap";
  return unwrap<string>(await supabase.rpc(fn, { _token: token, _gift: giftId as string, _version: version }));
}
export async function describeGift(token: string, giftId: string, text: string) {
  return unwrap<string>(await supabase.rpc("we_describe", { _token: token, _gift: giftId, _text: text }));
}
export async function setMode(gameId: string, mode: string) { return unwrap<string>(await supabase.rpc("we_set_mode", { _game: gameId, _mode: mode })); }
export async function twist(gameId: string, version: number, action?: "left" | "right") {
  return unwrap<{ error: string } | Record<string, unknown>>(await supabase.rpc("we_twist", { _game: gameId, _version: version, ...(action ? { _action: action } : {}) }));
}
