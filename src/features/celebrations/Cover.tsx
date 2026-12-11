import { useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { ImagePlus, Loader2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import type { Celebration } from "./api";

const BUCKET = "celebration-covers";
const TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

export function useCoverUrl(path: string | null) {
  return useQuery({
    queryKey: ["cover", path], enabled: Boolean(path), staleTime: 50 * 60_000,
    queryFn: async () => (await supabase.storage.from(BUCKET).createSignedUrl(path as string, 3600)).data?.signedUrl ?? null,
  });
}

export function CoverImage({ c }: { c: Celebration }) {
  const url = useCoverUrl(c.cover_path);
  if (!c.cover_path || !url.data) return null;
  return <img src={url.data} alt="" className="aspect-[16/7] w-full rounded-2xl border border-border object-cover" />;
}

export function CoverEditor({ c }: { c: Celebration }) {
  const { t } = useTranslation("celebrations");
  const qc = useQueryClient();
  const input = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const refresh = () => { void qc.invalidateQueries({ queryKey: ["celebration", c.id] }); void qc.invalidateQueries({ queryKey: ["celebrations"] }); };
  const upload = useMutation({
    mutationFn: async (file: File) => {
      const ext = TYPES[file.type];
      if (!ext) throw new Error("type");
      if (file.size > 5 * 1024 * 1024) throw new Error("size");
      const path = `${c.id}/cover-${Date.now()}.${ext}`;
      const up = await supabase.storage.from(BUCKET).upload(path, file, { contentType: file.type, upsert: false });
      if (up.error) throw new Error("upload");
      const { error } = await supabase.from("celebrations").update({ cover_path: path }).eq("id", c.id);
      if (error) { await supabase.storage.from(BUCKET).remove([path]); throw new Error("upload"); }
      if (c.cover_path) await supabase.storage.from(BUCKET).remove([c.cover_path]);
    },
    onSuccess: () => { setMsg(t("cover.saved")); refresh(); },
    onError: (e) => setMsg(t(`cover.errors.${["type", "size"].includes(e.message) ? e.message : "upload"}`)),
  });
  const remove = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("celebrations").update({ cover_path: null }).eq("id", c.id);
      if (error) throw error;
      if (c.cover_path) await supabase.storage.from(BUCKET).remove([c.cover_path]);
    },
    onSuccess: () => { setMsg(t("cover.removed")); refresh(); },
    onError: () => setMsg(t("cover.errors.upload")),
  });
  const busy = upload.isPending || remove.isPending;
  return (
    <section className="space-y-3 rounded-2xl border border-border bg-card/50 p-5">
      <h3 className="text-base text-ivory">{t("cover.title")}</h3>
      <p className="text-sm text-muted-foreground">{t("cover.body")}</p>
      <CoverImage c={c} />
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" aria-hidden tabIndex={-1}
        onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) { setMsg(null); upload.mutate(f); } }} />
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" className="bg-transparent" disabled={busy} onClick={() => input.current?.click()}>
          {upload.isPending ? <Loader2 className="animate-spin" aria-hidden /> : <ImagePlus aria-hidden />} {c.cover_path ? t("cover.change") : t("cover.upload")}
        </Button>
        {c.cover_path && <Button type="button" variant="ghost" disabled={busy} onClick={() => remove.mutate()}><Trash2 aria-hidden /> {t("cover.remove")}</Button>}
      </div>
      <p role="status" className="text-sm text-champagne">{msg ?? ""}</p>
    </section>
  );
}
