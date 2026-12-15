// Store purchases (App Store / Google Play) through the RevenueCat Capacitor plugin that ships in
// the native shell (native/). Apple and Google do not accept the web checkout inside their apps.
import { callNative } from "@/lib/native";

/** The package object exactly as the plugin returned it: it must go back untouched to purchasePackage. */
export type NativePackage = { identifier: string; product: { title: string; priceString: string } };
type Offerings = { all?: Record<string, { availablePackages?: NativePackage[] } | undefined> };

/** RevenueCat's "purchase cancelled by the user" code: not an error to show. */
export const NATIVE_PURCHASE_CANCELLED = "1";

let configuredFor: string | null = null;

/** Same app user id as the web (the Supabase user id), so the server check finds the purchase. */
export async function configureNative(apiKey: string, userId: string): Promise<void> {
  if (configuredFor === userId) return;
  if (configuredFor === null) await callNative("Purchases", "configure", { apiKey, appUserID: userId });
  else await callNative("Purchases", "logIn", { appUserID: userId });
  configuredFor = userId;
}

/** Asks RevenueCat for this customer, which also registers an account it has never seen. */
export function nativeCustomerInfo(): Promise<unknown> {
  return callNative("Purchases", "getCustomerInfo");
}

export async function nativeOfferings(): Promise<NativePackage[]> {
  const offerings = await callNative<Offerings>("Purchases", "getOfferings");
  return offerings.all?.["default"]?.availablePackages ?? [];
}

export function nativePurchase(aPackage: NativePackage): Promise<unknown> {
  return callNative("Purchases", "purchasePackage", { aPackage });
}

/** Re-sends the device's store receipts to RevenueCat ("Restore purchases", required by Apple). */
export function nativeRestore(): Promise<unknown> {
  return callNative("Purchases", "restorePurchases");
}

/** Test seam. */
export function resetNativePurchases() {
  configuredFor = null;
}
