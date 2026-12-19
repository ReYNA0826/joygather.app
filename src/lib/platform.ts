import { useSyncExternalStore } from "react";

/**
 * True inside the store apps (iOS / Android Capacitor shell), false in any browser and on the server.
 * The single switch for hiding Plans, Premium, purchases and payments in the native app: the store
 * builds ship without them until in-app purchases are ready for review.
 */
export function isNativeApp(): boolean {
  if (typeof window === "undefined") return false;
  const cap = (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor;
  return cap?.isNativePlatform?.() === true;
}

const noSubscribe = () => () => {};
const serverSnapshot = () => false;

/**
 * isNativeApp() for components that also render on the server (landing): the server and the first
 * client render agree on false, then the app swaps — avoids hydration mismatches.
 */
export function useIsNativeApp(): boolean {
  return useSyncExternalStore(noSubscribe, isNativeApp, serverSnapshot);
}
