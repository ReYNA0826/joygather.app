import { describe, expect, it, vi } from "vitest";
import {
  LOOKUPS,
  joinDestination,
  resolveCode,
  type LookupRequest,
} from "@/features/join/resolver";
const id = "12345678-1234-4234-8234-123456789012";
const value = (rpc: string, status = "lobby", mode = "wheel") => ({
  id,
  name: "Test game",
  status,
  ...(rpc === "we_lookup" ? { players: 2, max_players: 3 } : {}),
  ...(rpc === "pg_lookup" ? { mode } : {}),
});
const run = (code: string, request: LookupRequest, timeout = 50) =>
  resolveCode(code, request, new AbortController().signal, timeout);
describe("public code resolver", () => {
  it.each(["", "  ", "ABC", "ABCDEFG", "ABC12!", "AB C12"])(
    "rejects %j without calling an RPC",
    async (code) => {
      const request = vi.fn();
      expect((await run(code, request)).state).toBe(code.trim() ? "invalid" : "empty");
      expect(request).not.toHaveBeenCalled();
    },
  );
  it.each([
    ["we_lookup", "elephant", "/we/join"],
    ["tq_lookup", "trivia", "/trivia/join"],
    ["bg_lookup", "bingo", "/bingo/join"],
    ["pg_lookup", "wheel", "/party/join"],
  ] as const)("routes %s and normalizes the code", async (rpc, kind, to) => {
    const request = vi.fn(async (fn: string) => ({
      data: fn === rpc ? value(fn) : null,
      error: null,
    }));
    expect(await run(" abc234 ", request)).toEqual({
      state: "found",
      code: "ABC234",
      matches: [{ kind, name: "Test game", status: "lobby" }],
    });
    expect(request.mock.calls.map((c) => c[0])).toEqual([...LOOKUPS]);
    expect(joinDestination(kind)).toBe(to);
  });
  it("keeps voting distinct from wheel", async () => {
    const r = await run("ABC234", async (fn) => ({
      data: fn === "pg_lookup" ? value(fn, "lobby", "voting") : null,
      error: null,
    }));
    expect(r).toMatchObject({ matches: [{ kind: "voting" }] });
  });
  it("returns not found only when all four catalogs succeed with null", async () => {
    expect(await run("ABC234", async () => ({ data: null, error: null }))).toEqual({
      state: "notFound",
    });
  });
  it("preserves every collision, including finished games, without exposing ids or keys", async () => {
    const r = await run("ABC234", async (fn) => ({
      data:
        fn === "pg_lookup"
          ? null
          : { ...value(fn, fn === "tq_lookup" ? "finished" : "lobby"), screen_code: "private" },
      error: null,
    }));
    expect(r).toEqual({
      state: "found",
      code: "ABC234",
      matches: [
        { kind: "elephant", name: "Test game", status: "lobby" },
        { kind: "trivia", name: "Test game", status: "finished" },
        { kind: "bingo", name: "Test game", status: "lobby" },
      ],
    });
  });
  it("does not auto-route a match after a partial error", async () => {
    expect(
      await run("ABC234", async (fn) => ({
        data: fn === "we_lookup" ? value(fn) : null,
        error: fn === "bg_lookup" ? { message: "network" } : null,
      })),
    ).toEqual({ state: "unavailable" });
  });
  it("distinguishes rejected network from missing code", async () => {
    expect(
      await run("ABC234", async () => {
        throw Error("network");
      }),
    ).toEqual({ state: "unavailable" });
  });
  it.each([
    {},
    [],
    { id, name: "Test game", status: "invented" },
    { ...value("pg_lookup"), mode: "other" },
  ])("rejects malformed public JSON", async (data) => {
    expect(
      await run("ABC234", async (fn) => ({ data: fn === "pg_lookup" ? data : null, error: null })),
    ).toEqual({ state: "unavailable" });
  });
  it("bounds a hung lookup and aborts its request", async () => {
    let signal: AbortSignal | undefined;
    expect(
      await run(
        "ABC234",
        async (_rpc, _code, s) => {
          signal = s;
          return new Promise(() => {});
        },
        5,
      ),
    ).toEqual({ state: "unavailable" });
    expect(signal?.aborted).toBe(true);
  });
  it("ignores an aborted request even if the adapter resolves successfully", async () => {
    const c = new AbortController();
    c.abort();
    expect(
      await resolveCode("ABC234", async (fn) => ({ data: value(fn), error: null }), c.signal),
    ).toEqual({ state: "unavailable" });
  });
});
