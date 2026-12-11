import { queryOptions, useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { TriviaQuestion } from "./questions";

export const POLL_MS = 1500;
const SEAT = (id: string) => `jg-tq-seat:${id}`;
export function saveSeat(id: string, token: string) { try { localStorage.setItem(SEAT(id), token); } catch { /* blocked */ } }
export function readSeat(id: string): string | null { try { return localStorage.getItem(SEAT(id)); } catch { return null; } }

export interface TqPlayer { id: string; name: string; score: number }
export interface TqSnapshot {
  id: string; name: string; status: "lobby" | "question" | "reveal" | "finished"; version: number; index: number; total: number;
  seconds: number; deadline: string | null; server_now: string; join_code: string | null; screen_code: string | null;
  question: { prompt: string; options: string[] } | null; correct: number | null; counts: number[] | null; answered: number;
  players: TqPlayer[]; me: { id: string; name: string; score: number; choice: number | null; points: number | null } | null;
}
export type LiveTq = TqSnapshot & { offset: number };

function unwrap<T>(res: { data: unknown; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data as T;
}

function usePolled(key: unknown[], fn: () => Promise<TqSnapshot | null>, enabled = true) {
  return useQuery({
    queryKey: key, enabled, retry: 1, refetchInterval: POLL_MS, refetchIntervalInBackground: false,
    queryFn: async (): Promise<LiveTq | null> => {
      const sent = Date.now();
      const s = await fn();
      if (!s) return null;
      return { ...s, offset: new Date(s.server_now).getTime() - (sent + Date.now()) / 2 };
    },
  });
}
export const useHostState = (id: string) => usePolled(["tq-host", id], async () => unwrap(await supabase.rpc("tq_host_state", { _game: id })));
export const usePlayerState = (token: string | null) => usePolled(["tq-player", token], async () => unwrap(await supabase.rpc("tq_state", { _token: token ?? "" })), token != null);
export const useScreenState = (code: string) => usePolled(["tq-screen", code], async () => unwrap(await supabase.rpc("tq_screen", { _code: code })));

export const triviaGamesQuery = () => queryOptions({
  queryKey: ["tq-games"],
  queryFn: async () => unwrap<{ id: string; name: string; status: string; join_code: string; created_at: string }[]>(
    await supabase.from("tq_games").select("id, name, status, join_code, created_at").order("created_at", { ascending: false })) ?? [],
});

export async function createTrivia(name: string, seconds: number, questions: TriviaQuestion[]) {
  return unwrap<string>(await supabase.rpc("tq_create_game", { _name: name, _seconds: seconds, _questions: questions as unknown as never }));
}
export async function deleteTrivia(id: string) { const { error } = await supabase.from("tq_games").delete().eq("id", id); if (error) throw new Error(error.message); }
export async function hostStep(id: string, action: "start" | "reveal" | "next" | "end", version: number) {
  return unwrap<string>(await supabase.rpc("tq_host_step", { _game: id, _action: action, _version: version }));
}
export async function lookupTrivia(code: string) { return unwrap<{ id: string; name: string; status: string } | null>(await supabase.rpc("tq_lookup", { _code: code })); }
export async function joinTrivia(code: string, name: string) {
  return unwrap<{ game_id?: string; token?: string; error?: string }>(await supabase.rpc("tq_join", { _code: code, _name: name }));
}
export async function answer(token: string, position: number, choice: number) {
  return unwrap<string>(await supabase.rpc("tq_answer", { _token: token, _position: position, _choice: choice }));
}
