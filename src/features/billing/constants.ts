export const PREMIUM_ENTITLEMENT = "joygather_premium";
export const PACKAGE_ORDER = ["$rc_monthly", "$rc_annual"] as const;

export function canPurchaseSandbox(verified: boolean | null, sandbox: boolean, premium: boolean, busy: boolean, serverSandboxAllowed = false) {
  return serverSandboxAllowed && verified === true && sandbox && !premium && !busy;
}

/** Monthly first, then annual, then anything else RevenueCat adds later. */
export function sortPackages<T extends { identifier: string }>(pkgs: readonly T[]): T[] {
  const rank = (id: string) => {
    const i = (PACKAGE_ORDER as readonly string[]).indexOf(id);
    return i === -1 ? PACKAGE_ORDER.length : i;
  };
  return [...pkgs].sort((a, b) => rank(a.identifier) - rank(b.identifier));
}

export function hasPremium(active: Record<string, unknown>): boolean {
  return Object.prototype.hasOwnProperty.call(active, PREMIUM_ENTITLEMENT);
}
