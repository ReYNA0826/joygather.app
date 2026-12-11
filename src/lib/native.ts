/**
 * The store apps (iOS / Android) are a Capacitor shell that loads this same site, so the page can
 * tell it is inside the app and reach native plugins through the bridge Capacitor injects.
 */
type CapacitorBridge = {
  isNativePlatform?: () => boolean;
  getPlatform?: () => string;
  nativePromise?: (plugin: string, method: string, options?: unknown) => Promise<unknown>;
};

export type NativePlatform = "ios" | "android";

function bridge(): CapacitorBridge | null {
  if (typeof window === "undefined") return null;
  const cap = (window as unknown as { Capacitor?: CapacitorBridge }).Capacitor;
  return cap && cap.isNativePlatform?.() === true ? cap : null;
}

/** "ios" / "android" inside the store app, null in any browser. */
export function nativePlatform(): NativePlatform | null {
  const platform = bridge()?.getPlatform?.();
  return platform === "ios" || platform === "android" ? platform : null;
}

/** Calls a native plugin method. Rejects when not running inside the app. */
export function callNative<T>(plugin: string, method: string, options?: unknown): Promise<T> {
  const cap = bridge();
  if (!cap?.nativePromise) return Promise.reject(new Error("native_unavailable"));
  return cap.nativePromise(plugin, method, options) as Promise<T>;
}
