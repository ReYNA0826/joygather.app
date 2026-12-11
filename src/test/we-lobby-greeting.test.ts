import { describe, expect, it } from "vitest";
import { lobbyGreetKey, takeLobbyGreeting } from "@/features/elephant/LobbyWelcome";

const mem = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) }; };

describe("lobby Jolly greeting", () => {
  it("greets once per game in a tab; refresh/reconnect does not replay it", () => {
    const s = mem();
    expect(takeLobbyGreeting("g1", s)).toBe(true);
    expect(takeLobbyGreeting("g1", s)).toBe(false);
    expect(s.getItem(lobbyGreetKey("g1"))).toBe("1");
  });
  it("a different game greets again", () => {
    const s = mem();
    takeLobbyGreeting("g1", s);
    expect(takeLobbyGreeting("g2", s)).toBe(true);
  });
  it("blocked storage still allows the single greeting of this visit", () => {
    expect(takeLobbyGreeting("g1", { getItem: () => { throw new Error("blocked"); }, setItem: () => undefined })).toBe(true);
    expect(takeLobbyGreeting("g1", null)).toBe(true);
  });
});
