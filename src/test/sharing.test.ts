import { describe, expect, it } from "vitest";
import { composeLines, mailtoHref, smsHref, whatsappHref, withLink } from "@/features/sharing/links";

const c = { url: "https://joygather.app/app/secret-santa/join/abc", message: "Join “Office” & have fun", subject: "Secret Santa: Office" };

describe("share links", () => {
  it("WhatsApp uses wa.me with the message and link encoded", () => {
    const h = whatsappHref(c);
    expect(h.startsWith("https://wa.me/?text=")).toBe(true);
    expect(decodeURIComponent(h.split("text=")[1] ?? "")).toBe(`${c.message}\n\n${c.url}`);
  });
  it("SMS uses the sms: body", () => {
    expect(decodeURIComponent(smsHref(c).split("body=")[1] ?? "")).toContain(c.url);
  });
  it("email prefills subject and body", () => {
    const h = mailtoHref(c);
    expect(h).toContain(`subject=${encodeURIComponent(c.subject)}`);
    expect(decodeURIComponent(h.split("body=")[1] ?? "")).toContain(c.url);
  });
  it("never duplicates the link", () => expect(withLink(`x ${c.url}`, c.url)).toBe(`x ${c.url}`));
  it("drops unset facts", () => expect(composeLines(["a", null, false, "", "b"])).toBe("a\nb"));
});
