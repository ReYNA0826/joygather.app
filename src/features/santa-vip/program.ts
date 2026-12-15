import { z } from "zod";

/**
 * Santa VIP control room: the night's program and what the TV shows.
 * The program comes from the private Santa VIP package (santa_vip_control_room.json) and is stored
 * in santa_vip_content for the host only. It is never bundled with the app.
 */

const text = z.string().max(20000);
const screenSchema = z.object({
  eyebrow: z.string().max(200),
  title: z.string().max(300),
  subtitle: z.string().max(400),
});

const base = {
  id: z.string().max(60),
  title: z.string().max(200),
  script: text.optional(),
  note: z.string().max(400).optional(),
};

export const momentSchema = z.discriminatedUnion("kind", [
  z.object({ ...base, kind: z.literal("idle") }),
  z.object({ ...base, kind: z.literal("title"), screen: screenSchema }),
  z.object({ ...base, kind: z.literal("video"), video: z.string().max(40) }),
  z.object({ ...base, kind: z.literal("gifts") }),
  z.object({
    ...base,
    kind: z.literal("award"),
    honoree: z.object({
      name: z.string().max(120),
      spoken: z.string().max(120),
      award: z.string().max(160),
      pronunciation: z.string().max(200),
    }),
    transition: text,
    speeches: z.array(z.object({ style: z.string().max(10), text })).max(5),
    steps: z.array(z.object({ screen: z.string().max(300), visual: z.string().max(600) })).max(20),
    video: z.string().max(40),
  }),
]);
export type Moment = z.infer<typeof momentSchema>;

export const programSchema = z.object({
  version: z.number(),
  event: z.object({
    name_es: z.string().max(200),
    subtitle_es: z.string().max(200),
    team_es: z.string().max(200),
  }),
  segments: z
    .array(
      z.object({
        id: z.string().max(60),
        title: z.string().max(200),
        moments: z.array(momentSchema).max(80),
      }),
    )
    .max(40),
  videos: z
    .array(z.object({ slot: z.string().regex(/^[a-z0-9-]{1,40}$/), label: z.string().max(160) }))
    .max(60),
});
export type Program = z.infer<typeof programSchema>;

/** What the Santa screen shows. `nonce` makes the same video replay when it is sent again. */
export const sceneSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("idle") }),
  z.object({ kind: z.literal("black") }),
  z.object({
    kind: z.literal("title"),
    eyebrow: z.string().max(200),
    title: z.string().max(300),
    subtitle: z.string().max(400),
  }),
  z.object({
    kind: z.literal("video"),
    slot: z.string().regex(/^[a-z0-9-]{1,40}$/),
    label: z.string().max(160),
    nonce: z.number(),
  }),
  // `muted`: the host paused Santa's microphone from the control room (he keeps talking, but hears nothing).
  z.object({ kind: z.literal("live"), nonce: z.number(), muted: z.boolean().optional() }),
  z.object({
    kind: z.literal("gift"),
    number: z.number().int(),
    name: z.string().max(120),
    description: z.string().max(300).nullable(),
  }),
]);
export type Scene = z.infer<typeof sceneSchema>;

export function parseScene(raw: unknown): Scene {
  const parsed = sceneSchema.safeParse(raw);
  return parsed.success ? parsed.data : { kind: "idle" };
}

export function parseProgram(raw: unknown): Program | null {
  const parsed = programSchema.safeParse(raw);
  return parsed.success ? parsed.data : null;
}

/** Short label of a scene, for the "on screen now" bar of the control room. */
export function sceneLabel(scene: Scene): string {
  switch (scene.kind) {
    case "idle":
      return "Pantalla de espera";
    case "black":
      return "Pantalla en negro";
    case "title":
      return scene.title;
    case "video":
      return `Video: ${scene.label}`;
    case "gift":
      return `Regalo n.º ${scene.number}`;
    case "live":
      return scene.muted ? "Santa en vivo (micrófono en pausa)" : "Santa en vivo";
  }
}

/** Storage path of a video slot, always inside the host's own folder. */
export function videoPath(ownerId: string, slot: string) {
  return `${ownerId}/${slot}.mp4`;
}
