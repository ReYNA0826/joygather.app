import { afterEach, describe, expect, it, vi } from "vitest";

const auth = vi.hoisted(() => ({ signInWithOAuth: vi.fn(), signInWithIdToken: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { auth } }));
import { socialConfigFromEnv, socialProviders, socialSignIn, type SocialConfig } from "@/features/auth/social";

const all: SocialConfig = { google: true, apple: true, googleWebClientId: "web.apps.googleusercontent.com", googleIosClientId: "ios.apps.googleusercontent.com" };
const nativePromise = vi.fn();
function installApp(platform: "ios" | "android") {
  (window as unknown as { Capacitor?: unknown }).Capacitor = { isNativePlatform: () => true, getPlatform: () => platform, nativePromise };
}
afterEach(() => { vi.clearAllMocks(); delete (window as unknown as { Capacitor?: unknown }).Capacitor; });

describe("which sign-in buttons appear", () => {
  it("nothing is offered until a provider is switched on", () => {
    const off = socialConfigFromEnv({});
    expect(socialProviders(off, null)).toEqual([]);
    expect(socialProviders(off, "ios")).toEqual([]);
    expect(socialProviders(off, "android")).toEqual([]);
  });
  it("web shows what is enabled, Apple first", () => {
    expect(socialProviders(all, null)).toEqual(["apple", "google"]);
    expect(socialProviders({ ...all, apple: false }, null)).toEqual(["google"]);
  });
  it("on iPhone Google never appears without Apple, and needs its iOS client id", () => {
    expect(socialProviders(all, "ios")).toEqual(["apple", "google"]);
    expect(socialProviders({ ...all, apple: false }, "ios")).toEqual([]);
    expect(socialProviders({ ...all, googleIosClientId: "" }, "ios")).toEqual(["apple"]);
  });
  it("on Android only Google, and only with its client id", () => {
    expect(socialProviders(all, "android")).toEqual(["google"]);
    expect(socialProviders({ ...all, googleWebClientId: "" }, "android")).toEqual([]);
  });
});

describe("signing in", () => {
  it("in a browser uses the redirect flow", async () => {
    auth.signInWithOAuth.mockResolvedValue({ error: null });
    expect(await socialSignIn("apple", all, "https://joygather.app/auth/login")).toBe(true);
    expect(auth.signInWithOAuth).toHaveBeenCalledWith({ provider: "apple", options: { redirectTo: "https://joygather.app/auth/login" } });
  });
  it("inside the app hands the phone's ID token to Supabase with the matching nonce, never a web redirect", async () => {
    installApp("ios");
    nativePromise.mockImplementation(async (_p: string, method: string) => (method === "login" ? { provider: "google", result: { idToken: "id.token.jwt" } } : {}));
    auth.signInWithIdToken.mockResolvedValue({ error: null });
    expect(await socialSignIn("google", all, "https://joygather.app/auth/login")).toBe(true);
    expect(auth.signInWithOAuth).not.toHaveBeenCalled();
    const login = nativePromise.mock.calls.find((call) => call[1] === "login")?.[2] as { provider: string; options: { nonce: string } };
    const sent = auth.signInWithIdToken.mock.calls[0]?.[0] as { provider: string; token: string; nonce: string };
    expect(login.provider).toBe("google");
    expect(sent).toMatchObject({ provider: "google", token: "id.token.jwt" });
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(sent.nonce));
    expect(login.options.nonce).toBe(Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join(""));
  });
  it("closing the phone's sheet is a quiet failure", async () => {
    installApp("ios");
    nativePromise.mockImplementation(async (_p: string, method: string) => { if (method === "login") throw new Error("cancelled"); return {}; });
    expect(await socialSignIn("apple", all, "x")).toBe(false);
    expect(auth.signInWithIdToken).not.toHaveBeenCalled();
  });
});
