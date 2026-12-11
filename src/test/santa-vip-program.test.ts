import { describe, expect, it } from "vitest";
import { parseProgram, parseScene, sceneLabel, videoPath } from "@/features/santa-vip/program";

const program = {
  version: 1,
  event: { name_es: "Evento", subtitle_es: "2026", team_es: "Equipo" },
  segments: [
    { id: "welcome", title: "Bienvenida", moments: [{ id: "w", title: "Video", kind: "video", video: "welcome", script: "Hola" }] },
    {
      id: "awards", title: "Premios", moments: [{
        id: "a1", title: "1. Premio — Persona", kind: "award",
        honoree: { name: "Persona", spoken: "Persona", award: "Premio", pronunciation: "pe-SO-na" },
        transition: "Sobre", speeches: [{ style: "CIN", text: "Discurso" }],
        steps: [{ screen: "Premio", visual: "" }], video: "exc26-01",
      }],
    },
  ],
  videos: [{ slot: "welcome", label: "Bienvenida" }, { slot: "exc26-01", label: "Premio — Persona" }],
};

describe("Santa VIP program", () => {
  it("accepts the exported program and rejects anything else", () => {
    expect(parseProgram(program)?.segments).toHaveLength(2);
    expect(parseProgram({ ...program, videos: [{ slot: "../otra/ruta", label: "x" }] })).toBeNull();
    expect(parseProgram("hola")).toBeNull();
  });
  it("falls back to the waiting screen on an unknown scene", () => {
    expect(parseScene({ kind: "hack" })).toEqual({ kind: "idle" });
    expect(parseScene({ kind: "gift", number: 7, name: "Monitor", description: null })).toMatchObject({ kind: "gift", number: 7 });
    expect(sceneLabel({ kind: "gift", number: 7, name: "Monitor", description: null })).toBe("Regalo n.º 7");
  });
  it("keeps every video inside the host's own folder", () => {
    expect(videoPath("owner-1", "welcome")).toBe("owner-1/welcome.mp4");
    expect(parseScene({ kind: "video", slot: "../x", label: "x", nonce: 1 })).toEqual({ kind: "idle" });
  });
});
