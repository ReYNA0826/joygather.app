import { describe, expect, it } from "vitest";
import {
  JOLLY_AI_STATES,
  isJollyAiLoop,
  jollyAiLevel,
  jollyAiState,
  parseJollyAiMessage,
} from "@/design-system/3d/jolly-ai-protocol";
import { flags } from "@/lib/flags";

const frame = {};

describe("Jolly AI", () => {
  it("has the ten states and is on now that the owner approved the scene", () => {
    expect([...JOLLY_AI_STATES].sort()).toEqual([
      "blink",
      "celebrating",
      "excited",
      "farewell",
      "greeting",
      "helping",
      "idle",
      "listening",
      "speaking",
      "thinking",
    ]);
    expect(JOLLY_AI_STATES.filter(isJollyAiLoop)).toEqual([
      "idle",
      "listening",
      "thinking",
      "speaking",
      "helping",
    ]);
    expect(flags.spline_jolly_ai).toBe(true);
  });
  it("builds messages and clamps the voice level", () => {
    expect(jollyAiState("thinking", "x")).toEqual({
      channel: "joygather",
      type: "state",
      name: "thinking",
      id: "x",
    });
    expect(jollyAiLevel(3).value).toBe(1);
    expect(jollyAiLevel(Number.NaN).value).toBe(0);
  });
  it("accepts only our own origin, our iframe, channel joygather and known states", () => {
    const S = window.location.origin;
    const msg = (data: unknown, origin = S, source: unknown = frame) =>
      parseJollyAiMessage({ origin, source, data }, frame);
    expect(
      msg({ channel: "joygather", event: "ready", states: ["idle"], missing: ["Festive"] }),
    ).toEqual({ kind: "ready", states: ["idle"], missing: ["Festive"] });
    expect(msg({ channel: "joygather", event: "stateEnd", name: "greeting", id: "a" })).toEqual({
      kind: "stateEnd",
      state: "greeting",
      id: "a",
    });
    expect(msg({ channel: "joygather", event: "stateStart", name: "fly" })).toBeNull();
    expect(msg({ channel: "joygather", event: "ready" }, "https://my.spline.design")).toBeNull();
    expect(msg({ channel: "joygather", event: "ready" }, S, {})).toBeNull();
    expect(msg({ event: "ready" })).toBeNull();
  });
});
