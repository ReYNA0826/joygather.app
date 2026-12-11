import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { ArrowLeft, Camera, Download, ImagePlus, Lock, Trash2, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { formatInZone } from "@/lib/datetime";
import { Confirm } from "@/features/celebrations/Confirm";
import { useAppUser } from "@/features/app/use-app-user";
import { MEMORY_BUCKET, memoryAlbumQuery, memoryAlbumsQuery, memoryPath, signMemoryUrls, validateMemoryFile, type MemoryItem } from "./api";

export function MemoriesListPage() {
  const { t, i18n } = useTranslation("memories");
  const { data } = useSuspenseQuery(memoryAlbumsQuery());
  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <header>
        <h1 className="text-3xl text-ivory sm:text-4xl">{t("title")}</h1>
        <p className="mt-2 text-muted-foreground">{t("subtitle")}</p>
      </header>
      {data.length === 0 ? (
        <section className="rounded-2xl border border-dashed border-border p-6 text-center">
          <Camera className="mx-auto size-8 text-champagne" aria-hidden />
          <h2 className="mt-3 text-xl text-ivory">{t("emptyTitle")}</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">{t("emptyBody")}</p>
        </section>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {data.map((a) => (
            <li key={a.id}>
              <Link to="/app/memories/$id" params={{ id: a.id }} className="block rounded-2xl border border-border bg-card/50 p-5 transition-colors hover:border-champagne/60">
                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                  <h2 className="min-w-0 truncate text-lg text-ivory">{a.title}</h2>
                  {a.is_host && <span className="shrink-0 rounded-full bg-champagne/15 px-2 py-0.5 text-xs text-champagne">{t("host")}</span>}
                </div>
                <p className="mt-1 text-sm text-muted-foreground">{formatInZone(a.starts_at, a.timezone, i18n.language)}</p>
                <p className="mt-3 text-sm text-ivory/90">{t("photos", { count: a.count })}</p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function MemoryAlbumPage({ id }: { id: string }) {
  const { t, i18n } = useTranslation("memories");
  const { user } = useAppUser();
  const qc = useQueryClient();
  const { data: album } = useSuspenseQuery(memoryAlbumQuery(id));
  const paths = album?.items.map((i) => i.photo_path) ?? [];
  const urls = useQuery({ queryKey: ["memory-urls", id, paths.join("|")], queryFn: () => signMemoryUrls(paths), staleTime: 30 * 60_000 });
  const fileInput = useRef<HTMLInputElement>(null);
  const [caption, setCaption] = useState("");
  const [status, setStatus] = useState<{ kind: "busy" | "ok" | "error"; text: string } | null>(null);

  useEffect(() => { if (status?.kind === "ok") { const h = setTimeout(() => setStatus(null), 3000); return () => clearTimeout(h); } return undefined; }, [status]);

  if (!album) {
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <BackLink />
        <p className="rounded-2xl border border-dashed border-border p-6 text-center text-muted-foreground">{t("notFound")}</p>
      </div>
    );
  }

  const refresh = () => Promise.all([qc.invalidateQueries({ queryKey: ["memory-album", id] }), qc.invalidateQueries({ queryKey: ["memory-albums"] })]);

  async function upload(file: File) {
    const err = validateMemoryFile(file);
    if (err) { setStatus({ kind: "error", text: t(err) }); return; }
    setStatus({ kind: "busy", text: t("uploading") });
    const path = memoryPath(id, user.id, file.type);
    const up = await supabase.storage.from(MEMORY_BUCKET).upload(path, file, { contentType: file.type, upsert: false });
    if (up.error) { setStatus({ kind: "error", text: t("errUpload") }); return; }
    const clean = caption.replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, 300);
    const ins = await supabase.from("celebration_memories").insert({ celebration_id: id, author_id: user.id, photo_path: path, caption: clean || null });
    if (ins.error) { await supabase.storage.from(MEMORY_BUCKET).remove([path]); setStatus({ kind: "error", text: t("errUpload") }); return; }
    setCaption("");
    setStatus({ kind: "ok", text: t("uploaded") });
    await refresh();
  }

  async function remove(item: MemoryItem) {
    const removed = await supabase.storage.from(MEMORY_BUCKET).remove([item.photo_path]);
    if (removed.error) { setStatus({ kind: "error", text: t("errUpload") }); return; }
    const del = await supabase.from("celebration_memories").delete().eq("id", item.id);
    if (del.error) { setStatus({ kind: "error", text: t("errUpload") }); return; }
    setStatus({ kind: "ok", text: t("deleted") });
    await refresh();
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <BackLink />
      <header>
        <h1 className="text-3xl text-ivory sm:text-4xl">{album.title}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{formatInZone(album.starts_at, album.timezone, i18n.language)}</p>
        <p className="mt-3 flex items-center gap-2 text-sm text-ivory/80"><Users className="size-4 shrink-0 text-champagne" aria-hidden />{t("shared", { photos: album.items.length, people: new Set(album.items.map((i) => i.author ?? "")).size })}</p>
        <p className="mt-2 flex items-start gap-2 text-sm text-ivory/80"><Lock className="mt-0.5 size-4 shrink-0 text-champagne" aria-hidden />{t("privacy")}</p>
      </header>

      <section className="rounded-2xl border border-border bg-card/50 p-4 sm:p-5">
        <h2 className="text-lg text-ivory">{t("add")}</h2>
        <div className="mt-3 flex flex-col gap-3 sm:flex-row">
          <Input value={caption} maxLength={300} onChange={(e) => setCaption(e.target.value)} placeholder={t("caption")} aria-label={t("caption")} className="min-w-0 flex-1" />
          <input ref={fileInput} className="sr-only" type="file" accept="image/jpeg,image/png,image/webp" tabIndex={-1} aria-hidden="true"
            onChange={(e) => { const f = e.target.files?.[0]; if (f) void upload(f); e.target.value = ""; }} />
          <Button type="button" disabled={status?.kind === "busy"} onClick={() => fileInput.current?.click()} className="shrink-0">
            <ImagePlus aria-hidden /> {status?.kind === "busy" ? t("uploading") : t("choose")}
          </Button>
        </div>
        <p role="status" aria-live="polite" className={"mt-2 min-h-5 text-sm " + (status?.kind === "error" ? "text-destructive" : "text-ivory/80")}>{status && status.kind !== "busy" ? status.text : ""}</p>
      </section>

      {album.items.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-border p-6 text-center text-muted-foreground">{t("noPhotos")}</p>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {album.items.map((m) => (
            <li key={m.id} className="overflow-hidden rounded-xl border border-border bg-card/50">
              <div className="aspect-square bg-muted/30">
                {urls.data?.[m.photo_path] && (
                  <a href={urls.data[m.photo_path]} target="_blank" rel="noopener noreferrer" aria-label={t("view")} className="block size-full">
                    <img src={urls.data[m.photo_path]} alt={m.caption ?? ""} loading="lazy" className="size-full object-cover" />
                  </a>
                )}
              </div>
              <div className="space-y-1 p-2.5">
                {m.caption && <p className="break-words text-sm text-ivory">{m.caption}</p>}
                <div className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-1">
                  <p className="min-w-0 truncate text-xs text-muted-foreground">{t("by", { name: m.author || t("someone") })}</p>
                  {urls.data?.[m.photo_path] && (
                    <Button asChild variant="ghost" size="icon" className="size-8 shrink-0">
                      <a href={urls.data[m.photo_path] + "&download=joygather-" + m.id + ".jpg"} aria-label={t("download")}><Download className="size-4" aria-hidden /></a>
                    </Button>
                  )}
                  {(m.mine || album.is_host) && (
                    <Confirm title={t("delete")} body={t("confirmDelete")} action={t("delete")} onConfirm={() => void remove(m)}
                      trigger={<Button type="button" variant="ghost" size="icon" className="size-8 shrink-0" aria-label={t("delete")}><Trash2 className="size-4" aria-hidden /></Button>} />
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function BackLink() {
  const { t } = useTranslation("memories");
  return <Link to="/app/memories" className="inline-flex items-center gap-1 text-sm text-champagne underline-offset-4 hover:underline"><ArrowLeft className="size-4" aria-hidden /> {t("back")}</Link>;
}
