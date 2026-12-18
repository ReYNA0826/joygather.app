/**
 * Public store listings. The Google Play listing is still in review, so Android visitors use the
 * web app until PLAY_STORE_LIVE is switched on.
 */
export const APP_STORE_URL = "https://apps.apple.com/us/app/joygather-celebrations/id6846165739";
export const PLAY_STORE_URL = "https://play.google.com/store/apps/details?id=joygather.app";
export const PLAY_STORE_LIVE = false;

export type VisitorDevice = "ios" | "android" | "other";

/** Reads the visitor's device from the browser. iPadOS reports itself as a Mac with touch. */
export function visitorDevice(): VisitorDevice {
  if (typeof navigator === "undefined") return "other";
  const ua = navigator.userAgent;
  if (/iPhone|iPad|iPod/i.test(ua)) return "ios";
  if (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1) return "ios";
  if (/Android/i.test(ua)) return "android";
  return "other";
}

/** Store address for a device, or null when that device should stay on the web app. */
export function storeUrlFor(device: VisitorDevice): string | null {
  if (device === "ios") return APP_STORE_URL;
  if (device === "android" && PLAY_STORE_LIVE) return PLAY_STORE_URL;
  return null;
}
