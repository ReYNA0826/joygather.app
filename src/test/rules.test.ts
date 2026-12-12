import { describe, expect, it } from "vitest";
import { resolveInitialEffects, effectsCapabilities } from "@/design-system/effects/effects-prefs";
import { detectLanguage } from "@/lib/i18n";
import { getTimeParts, nextChristmasEve } from "@/lib/countdown";

describe("effects preferences", () => {
  it("defaults to Minimal when the visitor prefers reduced motion", () => {
    expect(resolveInitialEffects(null, true)).toBe("minimal");
  });
  it("defaults to Full otherwise", () => {
    expect(resolveInitialEffects(null, false)).toBe("full");
  });
  it("keeps a saved choice over the system setting", () => {
    expect(resolveInitialEffects("full", true)).toBe("full");
  });
  it("Soft has no particles or parallax; Minimal has no movement", () => {
    expect(effectsCapabilities("soft")).toEqual({ particles: false, parallax: false, movement: true });
    expect(effectsCapabilities("minimal").movement).toBe(false);
  });
});

describe("language detection", () => {
  it("uses the saved language first", () => {
    expect(detectLanguage("en", ["es-MX"])).toBe("en");
  });
  it("falls back to the browser language, then Spanish", () => {
    expect(detectLanguage(null, ["en-US"])).toBe("en");
    expect(detectLanguage(null, ["fr-FR"])).toBe("es");
  });
});

describe("countdown", () => {
  it("splits the remaining time", () => {
    const now = new Date(2026, 11, 8, 12, 0, 0);
    expect(getTimeParts(new Date(2026, 11, 9, 13, 1, 5), now)).toEqual({ days: 1, hours: 1, minutes: 1, seconds: 5, done: false });
  });
  it("targets next year's Christmas Eve once this year's has passed", () => {
    expect(nextChristmasEve(new Date(2026, 11, 26)).getFullYear()).toBe(2027);
  });
});

import { isFullAccount, loginSchema, signupSchema, newPasswordSchema } from "@/lib/auth";

describe("account rules", () => {
  it("guest (anonymous) sessions are not treated as signed in", () => {
    expect(isFullAccount({ is_anonymous: true })).toBe(false);
    expect(isFullAccount(null)).toBe(false);
    expect(isFullAccount({ is_anonymous: false })).toBe(true);
  });
  it("passwords need at least 8 characters and must match", () => {
    const base = { displayName: "Ana", email: "ana@example.com" };
    expect(signupSchema.safeParse({ ...base, password: "short", confirm: "short" }).success).toBe(false);
    expect(signupSchema.safeParse({ ...base, password: "longenough", confirm: "different1" }).success).toBe(false);
    expect(signupSchema.safeParse({ ...base, password: "longenough", confirm: "longenough" }).success).toBe(true);
    expect(newPasswordSchema.safeParse({ password: "longenough", confirm: "longenough" }).success).toBe(true);
  });
  it("sign-in requires a valid email", () => {
    expect(loginSchema.safeParse({ email: "nope", password: "x" }).success).toBe(false);
  });
});

import { publicUrl, SITE_URL } from "@/lib/site";

describe("public links", () => {
  it("use joygather.app from Lovable previews and keep only localhost local", () => {
    expect(publicUrl("/join", { hostname: "id-preview--x.lovable.app", origin: "https://id-preview--x.lovable.app" })).toBe("https://www.joygather.app/join");
    expect(publicUrl("/join", { hostname: "localhost", origin: "http://localhost:8080" })).toBe("http://localhost:8080/join");
  });
  it("keep Vercel test deployments on their own origin, without trusting look-alike hosts", () => {
    expect(publicUrl("/join", { hostname: "joygather-test.vercel.app", origin: "https://joygather-test.vercel.app" })).toBe("https://joygather-test.vercel.app/join");
    expect(publicUrl("/join", { hostname: "vercel.app.evil.com", origin: "https://vercel.app.evil.com" })).toBe("https://www.joygather.app/join");
    expect(publicUrl("/join", { hostname: "evilvercel.app", origin: "https://evilvercel.app" })).toBe("https://www.joygather.app/join");
  });
  it("use joygather.app elsewhere and on the server", () => {
    expect(publicUrl("/join", { hostname: "www.joygather.app", origin: "https://www.joygather.app" })).toBe("https://www.joygather.app/join");
    expect(publicUrl("/join", null)).toBe(`${SITE_URL}/join`);
  });
});
