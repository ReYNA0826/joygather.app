import { describe, expect, it } from "vitest";
import { buildGiftSceneUrl, parseSceneMessage } from "@/design-system/3d/spline-protocol";
import { flags } from "@/lib/flags";

const frame = {};
const ok = { origin: window.location.origin, source: frame, data: { source: "joygather", type: "ready" } };

describe("Spline gift box", () => {
  it("is on after the owner verified the scene", () => expect(flags.spline_gift_box).toBe(true));
  it("accepts only messages from our own origin (self-hosted scene), our iframe and source joygather", () => {
    expect(parseSceneMessage(ok, frame)).toEqual({ type: "ready" });
    expect(parseSceneMessage({ ...ok, origin: "https://evil.example" }, frame)).toBeNull();
    expect(parseSceneMessage({ ...ok, origin: "https://my.spline.design" }, frame)).toBeNull();
    expect(parseSceneMessage({ ...ok, source: {} }, frame)).toBeNull();
    expect(parseSceneMessage({ ...ok, data: { type: "ready" } }, frame)).toBeNull();
    expect(parseSceneMessage({ ...ok, data: { source: "joygather", type: "state", state: "open" } }, frame)).toEqual({ type: "state", state: "open" });
  });
  it("builds scene params from effects level", () => {
    const min = new URL(buildGiftSceneUrl({ parentOrigin: "https://a.test", background: "emerald", level: "minimal", reducedMotion: false }));
    expect(min.searchParams.get("rm")).toBe("1");
    expect(min.searchParams.get("celebration")).toBe("0");
    expect(min.searchParams.get("quality")).toBe("low");
    const full = new URL(buildGiftSceneUrl({ parentOrigin: "https://a.test", background: "ivory", level: "full", reducedMotion: false }));
    expect(full.searchParams.get("rm")).toBeNull();
    expect(full.searchParams.get("quality")).toBeNull();
    expect(full.searchParams.get("bg")).toBe("ivory");
    expect(full.searchParams.get("cameraFov")).toBe("45");
    expect(full.origin + full.pathname).toBe("https://a.test/scenes/gift-box.html");
  });
});
