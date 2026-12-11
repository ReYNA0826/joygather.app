/** Mirror of the server rules, used only to explain to the player why a button is disabled. The server decides. */
export const WE_MODES = ["classic", "magic_dice", "magic_wheel", "mystery_gifts", "left_right_story"] as const;
export type WeMode = (typeof WE_MODES)[number];
export interface WeTwist { mode: WeMode; value: number | null; effect: "pass_left" | "pass_right" | "lock" | "mystery" | "swap" | "keep"; gift: number | null; seq: number }
export type GameStatus = "lobby" | "playing" | "final_swap" | "paused" | "finished";
export type GiftStatus = "closed" | "open" | "locked";

export interface WeGame {
  id: string; name: string; status: GameStatus; version: number; join_code: string | null;
  budget_min: number | null; budget_max: number | null; currency: string;
  max_players: number; gift_count: number; max_steals: number; turn_seconds: number; final_swap: boolean;
  order_mode: "random" | "manual"; current_player_id: string | null; turn_deadline: string | null;
  paused_from: string | null; paused_remaining_ms: number | null;
  last_steal_gift: string | null; last_steal_from: string | null; last_steal_by: string | null;
  screen_code: string | null; mode: WeMode; last_twist: WeTwist | null;
}
export interface WePlayer { id: string; name: string; seat: number | null; connected: boolean }
export interface WeGift {
  id: string; number: number; status: GiftStatus; owner_id: string | null; opened_by: string | null;
  steal_count: number; description: string | null; has_photo: boolean;
}
export interface WeEvent { id: number; kind: string; actor_id: string | null; gift_id: string | null; from_id: string | null; at: string }
export interface WeSnapshot { server_now: string; game: WeGame; me: string | null; players: WePlayer[]; gifts: WeGift[]; events: WeEvent[] }

export type BlockReason =
  | "paused" | "not_running" | "not_your_turn" | "already_open" | "closed" | "locked" | "own_gift" | "no_steal_back" | "no_owner";

export function isMyTurn(s: Pick<WeSnapshot, "game" | "me">): boolean {
  return s.me != null && s.game.current_player_id === s.me && (s.game.status === "playing" || s.game.status === "final_swap");
}

function turnBlock(s: Pick<WeSnapshot, "game" | "me">): BlockReason | null {
  if (s.game.status === "paused") return "paused";
  if (!isMyTurn(s)) return s.game.status === "playing" || s.game.status === "final_swap" ? "not_your_turn" : "not_running";
  return null;
}

export function openBlock(s: Pick<WeSnapshot, "game" | "me">, gift: WeGift): BlockReason | null {
  if (s.game.status === "final_swap") return "not_running";
  return turnBlock(s) ?? (gift.status !== "closed" ? "already_open" : null);
}

export function stealBlock(s: Pick<WeSnapshot, "game" | "me">, gift: WeGift): BlockReason | null {
  const t = turnBlock(s);
  if (t) return t;
  if (gift.status === "closed") return "closed";
  if (gift.status === "locked") return "locked";
  if (gift.owner_id == null) return "no_owner";
  if (gift.owner_id === s.me) return "own_gift";
  if (s.game.status === "playing" && s.game.last_steal_gift === gift.id && s.game.last_steal_from === s.me) return "no_steal_back";
  return null;
}

/** Steals left before the gift locks. */
export function stealsLeft(gift: WeGift, maxSteals: number): number {
  return Math.max(0, maxSteals - gift.steal_count);
}

/** Milliseconds left on the turn, corrected for the device/server clock difference. */
export function remainingMs(game: Pick<WeGame, "status" | "turn_deadline" | "paused_remaining_ms">, serverOffsetMs: number, nowMs = Date.now()): number | null {
  if (game.status === "paused") return game.paused_remaining_ms;
  if (!game.turn_deadline) return null;
  return Math.max(0, new Date(game.turn_deadline).getTime() - (nowMs + serverOffsetMs));
}
