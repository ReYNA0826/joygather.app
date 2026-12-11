/** Share links opened in the user's own apps. No backend sending. */
export interface ShareContent { url: string; message: string; subject: string }

/** Message text plus the link on its own line (the link is never duplicated). */
export function withLink(message: string, url: string): string {
  return message.includes(url) ? message : `${message}\n\n${url}`;
}

export function whatsappHref(c: ShareContent): string {
  return `https://wa.me/?text=${encodeURIComponent(withLink(c.message, c.url))}`;
}

/** `sms:?&body=` is understood by both iOS and Android messaging apps. */
export function smsHref(c: ShareContent): string {
  return `sms:?&body=${encodeURIComponent(withLink(c.message, c.url))}`;
}

export function mailtoHref(c: ShareContent): string {
  return `mailto:?subject=${encodeURIComponent(c.subject)}&body=${encodeURIComponent(withLink(c.message, c.url))}`;
}

/** Joins non-empty lines; used to build invitation messages from public group facts only. */
export function composeLines(lines: (string | null | undefined | false)[]): string {
  return lines.filter((l): l is string => typeof l === "string" && l.trim().length > 0).join("\n");
}
