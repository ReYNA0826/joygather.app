// Browser-only: imported dynamically from effects/handlers.
import type { Purchases as PurchasesT } from "@revenuecat/purchases-js";

let current: { userId: string; instance: PurchasesT } | null = null;

export async function getPurchases(apiKey: string, userId: string): Promise<PurchasesT> {
  const { Purchases } = await import("@revenuecat/purchases-js");
  if (current && current.userId === userId) return current.instance;
  if (current) {
    await current.instance.changeUser(userId);
    current = { userId, instance: current.instance };
    return current.instance;
  }
  const instance = Purchases.configure({ apiKey, appUserId: userId });
  current = { userId, instance };
  return instance;
}
