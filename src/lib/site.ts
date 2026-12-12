/** Production domain. www is the main address; joygather.app (no www) redirects to it. */
export const SITE_URL = "https://www.joygather.app";

/**
 * Hosts Lovable serves previews and drafts from (the editor's embedded preview uses
 * *.lovableproject.com). Links made there must stay on the same origin: it talks to the
 * same backend and data, while joygather.app talks to production.
 */
const PREVIEW_ZONES = ["lovable.app", "lovableproject.com", "lovableproject-dev.com", "gpt-eng.com", "gptengineer.run"] as const;

/** True on Lovable previews/drafts and local development. Matches whole DNS labels only. */
export function isPreviewHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  if (host === "localhost" || host === "127.0.0.1") return true;
  return PREVIEW_ZONES.some((zone) => host.endsWith(`.${zone}`));
}

/** True only for local development, where a phone could not reach joygather.app's latest code anyway. */
export function isLocalHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  return host === "localhost" || host === "127.0.0.1";
}

/**
 * True on Vercel test deployments (*.vercel.app). They are public and talk to their own backend,
 * so links made there must stay on the same origin instead of pointing at joygather.app.
 */
export function isTestDeployHost(hostname: string): boolean {
  return hostname.toLowerCase().endsWith(".vercel.app");
}

/**
 * Absolute URL for shareable links (invites, QR codes), canonical and og:url.
 * Always www.joygather.app, also from Lovable previews: previews are private and ask guests to sign in to
 * Lovable, while every surface shares one backend, so the production link opens the same game/data.
 * Only localhost and Vercel test deployments (*.vercel.app) keep their own origin.
 */
export function publicUrl(path = "/", location: { hostname: string; origin: string } | null = typeof window === "undefined" ? null : window.location): string {
  const p = path.startsWith("/") ? path : `/${path}`;
  const base = location && (isLocalHost(location.hostname) || isTestDeployHost(location.hostname)) ? location.origin : SITE_URL;
  return base + p;
}
