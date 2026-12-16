import { beforeEach, describe, expect, it } from "vitest";
import {
  markTourDone,
  markWelcomed,
  resetWelcome,
  shouldWelcome,
} from "@/features/welcome/welcome-gate";
import { WELCOME_FEATURES } from "@/features/welcome/JollyWelcomePage";
import es from "@/locales/es/app.json";
import en from "@/locales/en/app.json";
import { safeNextPath } from "@/lib/next-path";

describe("Jolly welcome", () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  it("opens once per app session until the tour is finished", () => {
    expect(shouldWelcome("u1")).toBe(true);
    markWelcomed("u1");
    expect(shouldWelcome("u1")).toBe(false);
    expect(shouldWelcome("u2")).toBe(true); // another account on the same device
    sessionStorage.clear(); // the app is opened again later
    expect(shouldWelcome("u1")).toBe(true);
    markWelcomed("u1");
    resetWelcome(); // signing out greets again on the next sign-in
    expect(shouldWelcome("u1")).toBe(true);
    markTourDone("u1");
    sessionStorage.clear();
    expect(shouldWelcome("u1")).toBe(false);
    expect(shouldWelcome("u2")).toBe(true);
  });

  it("every option has texts in both languages and a private destination", () => {
    for (const f of WELCOME_FEATURES) {
      expect(es.welcome.features[f.key].title, f.key).toBeTruthy();
      expect(es.welcome.features[f.key].body, f.key).toBeTruthy();
      expect(en.welcome.features[f.key].title, f.key).toBeTruthy();
      expect(en.welcome.features[f.key].body, f.key).toBeTruthy();
      expect(safeNextPath(f.to), f.to).toBe(f.to);
    }
    expect(Object.keys(es.welcome.features).sort()).toEqual(
      WELCOME_FEATURES.map((f) => f.key).sort(),
    );
  });
});
