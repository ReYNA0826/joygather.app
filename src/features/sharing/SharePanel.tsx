import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { useTranslation } from "react-i18next";
import { Check, Copy, Download, Loader2, Mail, MessageCircle, MessageSquare, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { mailtoHref, smsHref, whatsappHref, withLink, type ShareContent } from "./links";

interface Props extends ShareContent {
  /** Show a downloadable QR of the link. */
  qr?: boolean;
  qrFileName?: string;
  title?: string;
  className?: string;
}

/** WhatsApp, SMS, email, copy, native share and optional QR — all sent from the user's own apps. */
export function SharePanel({ url, message, subject, qr = false, qrFileName = "joygather-qr.png", title, className }: Props) {
  const { t } = useTranslation("common");
  const [copied, setCopied] = useState(false);
  const [canShare, setCanShare] = useState(false);
  const [qrData, setQrData] = useState<string | null>(null);
  const [qrError, setQrError] = useState(false);
  const content = { url, message, subject };

  useEffect(() => { setCanShare(typeof navigator !== "undefined" && typeof navigator.share === "function"); }, []);
  useEffect(() => { setCopied(false); }, [url, message]);
  useEffect(() => {
    if (!qr) return;
    setQrData(null); setQrError(false);
    let alive = true;
    QRCode.toDataURL(url, { errorCorrectionLevel: "M", margin: 2, width: 512, color: { dark: "#101B35", light: "#FFFFFF" } })
      .then((d) => { if (alive) setQrData(d); })
      .catch(() => { if (alive) setQrError(true); });
    return () => { alive = false; };
  }, [qr, url]);

  const copy = async () => {
    try { await navigator.clipboard.writeText(url); setCopied(true); } catch { setCopied(false); }
  };
  const nativeShare = async () => {
    try { await navigator.share({ title: subject, text: withLink(message, url) }); } catch { /* cancelled */ }
  };
  const link = "inline-flex min-h-11 items-center justify-center gap-2 rounded-md border border-border bg-background/40 px-3 text-sm text-ivory transition-colors hover:border-champagne/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-champagne";

  return (
    <div className={cn("space-y-3", className)} role="group" aria-label={title ?? t("share.title")}>
      {title !== undefined && <p className="text-sm font-semibold text-ivory">{title}</p>}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        <a className={link} href={whatsappHref(content)} target="_blank" rel="noopener noreferrer"><MessageCircle className="size-4" aria-hidden /> {t("share.whatsapp")}</a>
        <a className={link} href={smsHref(content)}><MessageSquare className="size-4" aria-hidden /> {t("share.sms")}</a>
        <a className={link} href={mailtoHref(content)}><Mail className="size-4" aria-hidden /> {t("share.email")}</a>
        <Button type="button" onClick={() => void copy()} className="min-h-11">{copied ? <Check aria-hidden /> : <Copy aria-hidden />} {copied ? t("share.copied") : t("share.copy")}</Button>
        {canShare && <Button type="button" variant="outline" onClick={() => void nativeShare()} className="min-h-11 bg-transparent"><Share2 aria-hidden /> {t("share.more")}</Button>}
      </div>
      {qr && (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-background/40 p-4">
          {qrData ? <img src={qrData} alt={t("share.qrAlt")} className="size-48 rounded-lg bg-snow" width={192} height={192} />
            : qrError ? <p role="alert" className="text-sm text-[hsl(0_85%_75%)]">{t("share.qrError")}</p>
            : <Loader2 className="size-6 animate-spin text-champagne" aria-label={t("share.qrLoading")} />}
          {qrData && <Button asChild variant="outline" className="w-full min-h-11"><a href={qrData} download={qrFileName}><Download aria-hidden /> {t("share.qrDownload")}</a></Button>}
          <p className="text-center text-xs text-muted-foreground">{t("share.qrNote")}</p>
        </div>
      )}
      <p className="sr-only" aria-live="polite">{copied ? t("share.copied") : ""}</p>
    </div>
  );
}
