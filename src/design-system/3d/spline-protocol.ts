/** Message protocol of the JoyGather Spline scenes (my.spline.design controller). */
export const SPLINE_ORIGIN = "https://my.spline.design";
/** Self-hosted page (public/scenes) running the exported gift box plus our controller; the public viewer cannot run custom code. */
export const GIFT_SCENE_URL = "/scenes/gift-box.html";
/** The gift box page is served by this site, so its messages come from our own origin. */
export const giftSceneOrigin = () => (typeof window === "undefined" ? "" : window.location.origin);

export type GiftState = "idle" | "opening" | "celebration" | "open" | "resetting";
export type GiftBackground = "transparent" | "emerald" | "burgundy" | "ivory";

export type SceneMessage =
  | { type: "ready" }
  | { type: "state"; state: GiftState }
  | { type: "error"; message: string };

/** True when `source` is our iframe or a frame nested inside it (the Spline viewer may wrap the scene). */
export function isFromSceneFrame(source: unknown, frameWindow: unknown): boolean {
  if (!source || !frameWindow) return false;
  let w = source as { parent?: unknown } | null;
  for (let i = 0; i < 5 && w; i++) {
    if (w === frameWindow) return true;
    let parent: unknown;
    try { parent = w.parent; } catch { return false; }
    if (!parent || parent === w) return false;
    w = parent as { parent?: unknown };
  }
  return false;
}

/** Posts to our iframe and to frames nested one level inside it, always to the exact Spline origin. */
export function postToSceneFrames(frameWindow: Window | null | undefined, msg: unknown): void {
  if (!frameWindow) return;
  frameWindow.postMessage(msg, SPLINE_ORIGIN);
  try {
    for (let i = 0; i < frameWindow.frames.length; i++) frameWindow.frames[i]?.postMessage(msg, SPLINE_ORIGIN);
  } catch { /* cross-origin frame list unavailable */ }
}

const STATES: readonly string[] = ["idle", "opening", "celebration", "open", "resetting"];

/** Accepts a message only from the scene origin (this site), from our own iframe, tagged source:'joygather'. */
export function parseSceneMessage(
  e: { origin: string; source: unknown; data: unknown },
  frameWindow: unknown,
  origin: string = giftSceneOrigin(),
): SceneMessage | null {
  if (!origin || e.origin !== origin) return null;
  if (!isFromSceneFrame(e.source, frameWindow)) return null;
  const d = e.data;
  if (typeof d !== "object" || d === null) return null;
  const r = d as Record<string, unknown>;
  if (r["source"] !== "joygather") return null;
  if (r["type"] === "ready") return { type: "ready" };
  if (r["type"] === "state" && typeof r["state"] === "string" && STATES.includes(r["state"])) {
    return { type: "state", state: r["state"] as GiftState };
  }
  if (r["type"] === "error") return { type: "error", message: typeof r["message"] === "string" ? r["message"] : "scene error" };
  return null;
}

/** Builds the scene URL. Only display settings are sent — never personal data. */
export function buildGiftSceneUrl(opts: {
  parentOrigin: string;
  background: GiftBackground;
  level: "full" | "soft" | "minimal";
  reducedMotion: boolean;
}): string {
  const u = new URL(GIFT_SCENE_URL, opts.parentOrigin);
  u.searchParams.set("parentOrigin", opts.parentOrigin);
  u.searchParams.set("bg", opts.background);
  if (opts.level === "minimal" || opts.reducedMotion) u.searchParams.set("rm", "1");
  if (opts.level !== "full") u.searchParams.set("quality", "low");
  if (opts.level === "minimal") u.searchParams.set("celebration", "0");
  u.searchParams.set("cameraFov", "45");
  return u.toString();
}

export function hasWebGL(): boolean {
  try {
    const c = document.createElement("canvas");
    return Boolean(c.getContext("webgl2") ?? c.getContext("webgl"));
  } catch {
    return false;
  }
}
