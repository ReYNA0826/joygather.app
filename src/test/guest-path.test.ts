import { describe, expect, it } from "vitest";
import { isElephantGuestPath } from "@/lib/guest-path";
import { publicUrl } from "@/lib/site";

describe("guest QR destination", () => {
  it("sends a QR made on a private Lovable preview to joygather.app, never the preview's sign-in wall", () => {
    const origin = "https://preview--joygather.lovable.app";
    const url = new URL(
      publicUrl("/we/join?code=ABC123", { origin, hostname: new URL(origin).hostname }),
    );
    expect(url.origin).toBe("https://www.joygather.app");
    expect(url.pathname).toBe("/we/join");
    expect(url.searchParams.get("code")).toBe("ABC123");
  });
  it("recognizes join and seat recovery without requiring an account", () => {
    expect(isElephantGuestPath("/join")).toBe(true);
    expect(isElephantGuestPath("/we/join")).toBe(true);
    expect(isElephantGuestPath("/we/play/temporary-game")).toBe(true);
    expect(isElephantGuestPath("/we/rejoin/temporary-seat")).toBe(true);
  });
  it("does not change the host or authentication route classification", () => {
    expect(isElephantGuestPath("/app/white-elephant/temporary-game")).toBe(false);
    expect(isElephantGuestPath("/auth/login")).toBe(false);
    expect(isElephantGuestPath("/we/screen/temporary-screen")).toBe(false);
  });
  it.each(["trivia", "bingo", "party"])(
    "keeps %s guest navigation free of login invitations without changing host guards",
    (kind) => {
      expect(isElephantGuestPath(`/${kind}/join`)).toBe(true);
      expect(isElephantGuestPath(`/${kind}/play/temporary-game`)).toBe(true);
      expect(isElephantGuestPath(`/app/${kind}/temporary-game`)).toBe(false);
      expect(isElephantGuestPath(`/${kind}/screen/temporary-screen`)).toBe(false);
    },
  );
});
