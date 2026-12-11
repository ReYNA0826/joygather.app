import { z } from "zod";

export const LOOKUPS = ["we_lookup", "tq_lookup", "bg_lookup", "pg_lookup"] as const;
export type Lookup = (typeof LOOKUPS)[number];
export type GameKind = "elephant" | "trivia" | "bingo" | "wheel" | "voting";
export interface Match {
  kind: GameKind;
  name: string;
  status: string;
}
export type Resolution =
  | { state: "invalid" | "empty" | "notFound" | "unavailable" }
  | { state: "found"; code: string; matches: Match[] };
export type LookupRequest = (
  rpc: Lookup,
  code: string,
  signal: AbortSignal,
) => Promise<{ data: unknown; error: unknown }>;
export const joinDestination = (kind: GameKind) =>
  kind === "elephant"
    ? "/we/join"
    : kind === "trivia"
      ? "/trivia/join"
      : kind === "bingo"
        ? "/bingo/join"
        : "/party/join";
export const normalizeCode = (code: string) => code.trim().toUpperCase();

const base = z.object({ id: z.string().uuid(), name: z.string().min(1).max(100) });
const schemas = {
  we_lookup: base.extend({
    status: z.enum(["lobby", "playing", "final_swap", "paused", "finished"]),
    players: z.number().int().nonnegative(),
    max_players: z.number().int().positive(),
  }),
  tq_lookup: base.extend({ status: z.enum(["lobby", "question", "reveal", "finished"]) }),
  bg_lookup: base.extend({ status: z.enum(["lobby", "playing", "finished"]) }),
  pg_lookup: base.extend({
    status: z.enum(["lobby", "playing", "reveal", "finished"]),
    mode: z.enum(["wheel", "voting"]),
  }),
};

/** All four catalogs must succeed; a partial lookup could conceal a collision. */
export async function resolveCode(
  raw: string,
  request: LookupRequest,
  signal: AbortSignal,
  timeoutMs = 8000,
): Promise<Resolution> {
  const code = normalizeCode(raw);
  if (!code) return { state: "empty" };
  if (!/^[A-Z0-9]{6}$/.test(code)) return { state: "invalid" };
  const controller = new AbortController();
  const abort = () => controller.abort();
  signal.addEventListener("abort", abort, { once: true });
  if (signal.aborted) controller.abort();
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const expired = new Promise<never>((_, reject) => {
      timer = setTimeout(() => {
        controller.abort();
        reject(new Error("timeout"));
      }, timeoutMs);
    });
    const results = await Promise.race([
      Promise.all(
        LOOKUPS.map(async (rpc) => {
          const response = await request(rpc, code, controller.signal);
          if (response.error) throw new Error("lookup");
          if (response.data === null) return null;
          const parsed = schemas[rpc].safeParse(response.data);
          if (!parsed.success) throw new Error("shape");
          const value = parsed.data;
          const kind: GameKind =
            rpc === "we_lookup"
              ? "elephant"
              : rpc === "tq_lookup"
                ? "trivia"
                : rpc === "bg_lookup"
                  ? "bingo"
                  : "mode" in value && value.mode === "wheel"
                    ? "wheel"
                    : "voting";
          // Deliberately discard IDs, capacity and any extra fields before displaying choices.
          return { kind, name: value.name, status: value.status };
        }),
      ),
      expired,
    ]);
    if (signal.aborted) return { state: "unavailable" };
    const matches = results.filter((value) => value !== null);
    return matches.length ? { state: "found", code, matches } : { state: "notFound" };
  } catch {
    return { state: "unavailable" };
  } finally {
    clearTimeout(timer);
    controller.abort();
    signal.removeEventListener("abort", abort);
  }
}
