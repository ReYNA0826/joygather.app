import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { useQuery } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslation } from "react-i18next";
import { Ban, Download, Link2, Loader2, Pencil, Plus, RefreshCw, Trash2, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { publicUrl } from "@/lib/site";
import { SharePanel } from "@/features/sharing/SharePanel";
import { formatInZone } from "@/lib/datetime";
import { guestsQuery, useCreateGuestLink, useDeleteGuest, useRevokeGuestLink, useSaveGuest, type Celebration, type GuestRow } from "./api";
import { guestSchema, type GuestForm } from "./schema";
import { TextField } from "./fields";
import { Confirm } from "./Confirm";

const statusCls: Record<string, string> = {
  yes: "border-champagne/60 bg-champagne/15 text-champagne",
  maybe: "border-ivory/40 bg-ivory/10 text-ivory",
  no: "border-burgundy/70 bg-burgundy/25 text-ivory",
  pending: "border-border bg-background/40 text-muted-foreground",
};

export function GuestsTab({ celebration }: { celebration: Celebration }) {
  const { t, i18n } = useTranslation("celebrations");
  const guests = useQuery(guestsQuery(celebration.id));
  const [editing, setEditing] = useState<GuestRow | "new" | null>(null);
  const [link, setLink] = useState<{ name: string; url: string } | null>(null);
  const createLink = useCreateGuestLink(celebration.id);
  const revoke = useRevokeGuestLink(celebration.id);
  const del = useDeleteGuest(celebration.id);

  const generate = (g: GuestRow) =>
    createLink.mutate(g.id, { onSuccess: (token) => setLink({ name: g.name, url: publicUrl(`/i/${token}`) }) });

  const list = guests.data ?? [];
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <p className="min-w-0 text-sm text-muted-foreground">{t("guests.intro")}</p>
        <Button onClick={() => setEditing("new")} className="shrink-0"><Plus aria-hidden /> {t("guests.add")}</Button>
      </div>
      {(createLink.isError || revoke.isError || del.isError) && <p role="alert" className="text-sm text-[hsl(0_85%_75%)]">{t("errors.save")}</p>}
      {guests.isPending ? <p role="status" className="text-muted-foreground">{t("common.loading")}</p>
        : guests.isError ? <p role="alert" className="text-[hsl(0_85%_75%)]">{t("errors.loadGuests")}</p>
        : list.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border p-8 text-center">
            <Users className="mx-auto size-8 text-champagne" aria-hidden />
            <p className="mt-3 text-ivory">{t("guests.emptyTitle")}</p>
            <p className="mt-1 text-sm text-muted-foreground">{t("guests.emptyBody")}</p>
          </div>
        ) : (
          <ul className="space-y-3">
            {list.map((g) => {
              const status = g.response?.status ?? "pending";
              return (
                <li key={g.id} className="rounded-2xl border border-border bg-card/50 p-4">
                  <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-ivory">{g.name}</p>
                      {g.source === "open_link" && <p className="mt-0.5 text-xs text-champagne">{t("guests.viaGroup")}</p>}
                      <p className="truncate text-xs text-muted-foreground">{[g.email, g.phone].filter(Boolean).join(" · ") || t("guests.noContact")}</p>
                    </div>
                    <span className={`shrink-0 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${statusCls[status]}`}>{t(`status.${status}`)}</span>
                  </div>
                  {g.response && status !== "pending" && (
                    <dl className="mt-3 grid gap-1 text-sm text-ivory/85">
                      {status !== "no" && <div><dt className="inline text-muted-foreground">{t("guests.plusOnes")}: </dt><dd className="inline">{g.response.plus_ones} / {g.plus_ones_allowed}</dd></div>}
                      {g.response.dietary_notes && <div><dt className="inline text-muted-foreground">{t("rsvp.dietary")}: </dt><dd className="inline break-words">{g.response.dietary_notes}</dd></div>}
                      {g.response.bringing && <div><dt className="inline text-muted-foreground">{t("rsvp.bringing")}: </dt><dd className="inline break-words">{g.response.bringing}</dd></div>}
                      {g.response.message && <div><dt className="inline text-muted-foreground">{t("rsvp.message")}: </dt><dd className="inline break-words">“{g.response.message}”</dd></div>}
                    </dl>
                  )}
                  <p className="mt-3 text-xs text-muted-foreground">
                    {g.link?.active && g.link.expires_at
                      ? t("guests.linkActive", { date: formatInZone(g.link.expires_at, celebration.timezone, i18n.language, { dateStyle: "medium" }) })
                      : t("guests.linkNone")}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button size="sm" variant="outline" onClick={() => generate(g)} disabled={createLink.isPending}>
                      {g.link?.active ? <RefreshCw aria-hidden /> : <Link2 aria-hidden />} {g.link?.active ? t("guests.regenerate") : t("guests.createLink")}
                    </Button>
                    {g.link?.active && (
                      <Confirm title={t("guests.revokeTitle")} body={t("guests.revokeBody", { name: g.name })} action={t("guests.revoke")} onConfirm={() => revoke.mutate(g.id)}
                        trigger={<Button size="sm" variant="ghost"><Ban aria-hidden /> {t("guests.revoke")}</Button>} />
                    )}
                    <Button size="sm" variant="ghost" onClick={() => setEditing(g)} aria-label={`${t("guests.edit")} ${g.name}`}><Pencil aria-hidden /> <span className="hidden sm:inline">{t("guests.edit")}</span></Button>
                    <Confirm title={t("guests.deleteTitle")} body={t("guests.deleteBody", { name: g.name })} action={t("guests.delete")} onConfirm={() => del.mutate(g.id)}
                      trigger={<Button size="sm" variant="ghost" aria-label={`${t("guests.delete")} ${g.name}`}><Trash2 aria-hidden /> <span className="hidden sm:inline">{t("guests.delete")}</span></Button>} />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      <GuestDialog celebrationId={celebration.id} guest={editing} onClose={() => setEditing(null)} />
      <LinkDialog title={celebration.title} link={link} onClose={() => setLink(null)} />
    </div>
  );
}

function GuestDialog({ celebrationId, guest, onClose }: { celebrationId: string; guest: GuestRow | "new" | null; onClose: () => void }) {
  const { t } = useTranslation("celebrations");
  const save = useSaveGuest(celebrationId);
  const existing = guest && guest !== "new" ? guest : null;
  const form = useForm<GuestForm>({
    resolver: zodResolver(guestSchema),
    values: { name: existing?.name ?? "", email: existing?.email ?? "", phone: existing?.phone ?? "", plus_ones_allowed: String(existing?.plus_ones_allowed ?? 0) },
  });
  const submit = form.handleSubmit((values) => save.mutate({ id: existing?.id, values }, { onSuccess: () => { form.reset(); onClose(); } }));
  return (
    <Dialog open={guest !== null} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="border-border bg-forest">
        <DialogHeader>
          <DialogTitle className="text-ivory">{existing ? t("guests.editTitle") : t("guests.addTitle")}</DialogTitle>
          <DialogDescription>{t("guests.privacyNote")}</DialogDescription>
        </DialogHeader>
        <form onSubmit={(e) => void submit(e)} noValidate className="space-y-4">
          <TextField form={form} name="name" label={t("guests.name")} autoComplete="off" />
          <TextField form={form} name="email" type="email" inputMode="email" label={t("guests.email")} hint={t("form.optional")} autoComplete="off" />
          <TextField form={form} name="phone" type="tel" inputMode="tel" label={t("guests.phone")} hint={t("form.optional")} autoComplete="off" />
          <TextField form={form} name="plus_ones_allowed" inputMode="numeric" label={t("guests.plusOnesAllowed")} />
          {save.isError && <p role="alert" className="text-sm text-[hsl(0_85%_75%)]">{t("errors.save")}</p>}
          <Button type="submit" className="w-full" disabled={save.isPending}>{save.isPending && <Loader2 className="animate-spin" aria-hidden />} {t("common.save")}</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function LinkDialog({ title, link, onClose }: { title: string; link: { name: string; url: string } | null; onClose: () => void }) {
  const { t } = useTranslation("celebrations");
  const [qr, setQr] = useState<string | null>(null);
  const [qrError, setQrError] = useState(false);
  useEffect(() => {
    setQr(null); setQrError(false);
    if (!link) return;
    let alive = true;
    QRCode.toDataURL(link.url, { errorCorrectionLevel: "M", margin: 2, width: 512, color: { dark: "#101B35", light: "#FFFFFF" } })
      .then((d) => { if (alive) setQr(d); })
      .catch(() => { if (alive) setQrError(true); });
    return () => { alive = false; };
  }, [link]);
  const fileName = `joygather-${(link?.name ?? "invitado").replace(/[^\p{L}\p{N}]+/gu, "-").slice(0, 40)}.png`;
  return (
    <Dialog open={link !== null} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto border-border bg-forest">
        <DialogHeader>
          <DialogTitle className="text-ivory">{t("guests.linkTitle", { name: link?.name ?? "" })}</DialogTitle>
          <DialogDescription>{t("guests.linkOnce")}</DialogDescription>
        </DialogHeader>
        <Input readOnly value={link?.url ?? ""} aria-label={t("guests.linkLabel")} onFocus={(e) => e.currentTarget.select()} />
        {link && <SharePanel title={t("share.title")} url={link.url} subject={t("share.subject", { title })} message={t("share.message", { name: link.name, title })} />}
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-background/40 p-4">
          {qr ? <img src={qr} alt={t("guests.qrAlt", { name: link?.name ?? "" })} className="size-48 rounded-lg bg-snow" width={192} height={192} />
            : qrError ? <p role="alert" className="text-sm text-[hsl(0_85%_75%)]">{t("guests.qrError")}</p>
            : <Loader2 className="size-6 animate-spin text-champagne" aria-label={t("common.loading")} />}
          {qr && <Button asChild variant="outline" className="w-full"><a href={qr} download={fileName}><Download aria-hidden /> {t("guests.qrDownload")}</a></Button>}
          <p className="text-center text-xs text-muted-foreground">{t("guests.qrNote")}</p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
