import type { CreateInput } from "./api";

/** Validates the create form; returns an error key or the input. */
export function parseCreate(f: Record<string, string | boolean>): { error: string } | { value: CreateInput } {
  const s = (k: string) => String(f[k] ?? "").trim();
  const int = (k: string) => (/^\d+$/.test(s(k)) ? Number(s(k)) : NaN);
  const name = s("name");
  if (name.length < 1 || name.length > 100) return { error: "name" };
  const v = { players: int("players"), gifts: int("gifts"), steals: int("steals"), seconds: int("seconds") };
  if (!(v.players >= 2 && v.players <= 40 && v.gifts >= 2 && v.gifts <= 60 && v.steals >= 0 && v.steals <= 10 && v.seconds >= 15 && v.seconds <= 600)) return { error: "range" };
  if (v.gifts < v.players) return { error: "gifts" };
  const money = (k: string) => (s(k) === "" ? null : Number(s(k).replace(",", ".")));
  const bmin = money("bmin"), bmax = money("bmax");
  if ((bmin != null && !(bmin >= 0)) || (bmax != null && !(bmax >= 0)) || (bmin != null && bmax != null && bmin > bmax)) return { error: "budget" };
  return { value: { name, budget_min: bmin, budget_max: bmax, currency: s("currency") || "USD", max_players: v.players, gift_count: v.gifts, max_steals: v.steals, turn_seconds: v.seconds, final_swap: f["final"] === true, order_mode: f["order"] === "manual" ? "manual" : "random" } };
}

