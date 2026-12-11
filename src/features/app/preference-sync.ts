/** Never persist the pre-hydration language while applying the saved profile preference. */
export function languageSyncAction(pending: string | null, language: string, stored: string) {
  if (pending !== null) return language === pending ? "ready" : "wait";
  return language === stored ? "none" : "save";
}
