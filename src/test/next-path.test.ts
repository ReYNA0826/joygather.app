import { afterEach, describe, expect, it } from "vitest";
import { authReturnUrl, nextSearch, rememberNextPath, safeNextPath, takeNextPath, clearNextPath } from "@/lib/next-path";

afterEach(() => sessionStorage.clear());

describe("safe return destination after sign-in", () => {
  it("accepts the Secret Santa invitation path", () => {
    expect(safeNextPath("/app/secret-santa/join/a1b2c3d4e5f6a7b8c9")).toBe("/app/secret-santa/join/a1b2c3d4e5f6a7b8c9");
  });
  it.each([
    "//evil.example/app", "https://evil.example/app", "javascript:alert(1)", "/app\\evil.example", "/app/..%2F..%2Fevil",
    "/%2F%2Fevil.example", "/app//evil.example", "/app/../auth", "/apps", "/we/join?code=X", "", "/app/" + "a".repeat(400),
  ])("rejects %s", (bad) => {
    expect(safeNextPath(bad)).toBeNull();
    expect(takeNextPath(bad)).toBe("/app");
  });
  it("prefers the URL destination over the same-tab backup, and uses the backup when the URL has none", () => {
    rememberNextPath("/app/memories");
    expect(takeNextPath("/app/secret-santa/join/abc")).toBe("/app/secret-santa/join/abc");
    expect(takeNextPath(undefined)).toBe("/app/memories");
    clearNextPath();
    expect(takeNextPath(undefined)).toBe("/app");
  });
  it("never stores an unsafe backup", () => {
    rememberNextPath("//evil.example/app");
    expect(takeNextPath()).toBe("/app");
  });
  it("carries the invitation through the email confirmation / OAuth return link, in a new tab too", () => {
    const url = new URL(authReturnUrl("https://joygather.app", "/app/secret-santa/join/abc"));
    expect(url.origin).toBe("https://joygather.app");
    expect(url.pathname).toBe("/auth/login");
    expect(url.searchParams.get("next")).toBe("/app/secret-santa/join/abc");
    expect(takeNextPath(url.searchParams.get("next"))).toBe("/app/secret-santa/join/abc");
  });
  it("adds no next for normal sign-in or unsafe values", () => {
    expect(authReturnUrl("https://joygather.app", undefined)).toBe("https://joygather.app/auth/login");
    expect(authReturnUrl("https://joygather.app", "https://evil.example")).toBe("https://joygather.app/auth/login");
    expect(nextSearch("/app")).toEqual({});
  });
});
