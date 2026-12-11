const KEY = "jg-next";
const MAX = 300;
// Only same-site private pages: "/app" plus plain segments and a simple query. No "%", "\\", ":", "//" or dot segments,
// so encoded payloads, schemes and protocol-relative/external URLs can never pass.
const SHAPE = /^\/app(?:\/[A-Za-z0-9_~.-]+)*\/?(?:\?[A-Za-z0-9_~.=&-]*)?$/;

/** Returns the path when it is a safe in-app return destination, otherwise null. Single place for this rule. */
export function safeNextPath(raw: unknown): string | null {
  if (typeof raw !== "string" || raw.length === 0 || raw.length > MAX) return null;
  if (!SHAPE.test(raw)) return null;
  const path = raw.split("?")[0] ?? "";
  if (path.split("/").some((s) => s === "." || s === "..")) return null;
  return raw;
}

/** Remembers an in-app page to return to after signing in (session storage is only a same-tab backup of ?next=). */
export function rememberNextPath(path: string) {
  const safe = safeNextPath(path);
  try { if (safe && safe !== "/app") sessionStorage.setItem(KEY, safe); } catch { /* storage blocked */ }
}

/** Destination after sign-in: the validated ?next= from the URL first, then the same-tab backup, else /app. */
export function takeNextPath(fromUrl?: unknown): string {
  const url = safeNextPath(fromUrl);
  if (url) return url;
  try {
    const stored = safeNextPath(sessionStorage.getItem(KEY));
    if (stored) return stored;
  } catch { /* storage blocked */ }
  return "/app";
}

/** Called once the private area has loaded, so the remembered page is used only once. */
export function clearNextPath() {
  try { sessionStorage.removeItem(KEY); } catch { /* storage blocked */ }
}

/** Search object for /auth/login and /auth/signup links; drops anything unsafe or the default /app. */
export function nextSearch(next: unknown): { next?: string } {
  const safe = safeNextPath(next);
  return safe && safe !== "/app" ? { next: safe } : {};
}

/** Absolute auth return URL (email confirmation, OAuth) that carries the validated destination across tabs/devices. */
export function authReturnUrl(origin: string, next: unknown): string {
  const n = nextSearch(next).next;
  return origin + "/auth/login" + (n ? "?next=" + encodeURIComponent(n) : "");
}

/** validateSearch for the auth pages: keeps only a safe next. */
export function validateNextSearch(search: Record<string, unknown>): { next?: string } {
  return nextSearch(search["next"]);
}
