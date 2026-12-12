import { publicUrl } from "@/lib/site";

/** Public pages for Secret Santa guests (no account): the join form and each guest's private link. */
export const guestJoinPath = (code: string) => `/santa/join/${code}`;
export const guestPath = (token: string) => `/santa/me/${token}`;
export const guestJoinUrl = (code: string) => publicUrl(guestJoinPath(code));
export const guestUrl = (token: string) => publicUrl(guestPath(token));

/** /app/secret-santa/join/<code> → <code>, so signed-out visitors of old links land on the guest form. */
export function appJoinCode(pathname: string): string | null {
  const m = /^\/app\/secret-santa\/join\/([A-Za-z0-9]{1,64})\/?$/.exec(pathname);
  return m?.[1] ?? null;
}
