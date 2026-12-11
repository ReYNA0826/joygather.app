import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export const MEMORY_BUCKET = "celebration-memories";
export const MEMORY_MAX_BYTES = 8 * 1024 * 1024;
export const MEMORY_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;

export interface MemoryAlbumSummary { id: string; title: string; starts_at: string; timezone: string; is_host: boolean; count: number }
export interface MemoryItem { id: string; photo_path: string; caption: string | null; created_at: string; author: string | null; mine: boolean }
export interface MemoryAlbum extends Omit<MemoryAlbumSummary, "count"> { items: MemoryItem[] }

/** Returns an error key, or null when the file can be uploaded. */
export function validateMemoryFile(file: { type: string; size: number }): "errType" | "errSize" | null {
  if (!(MEMORY_TYPES as readonly string[]).includes(file.type)) return "errType";
  if (file.size <= 0 || file.size > MEMORY_MAX_BYTES) return "errSize";
  return null;
}

/** Storage path `<celebration>/<author>/<random>.<ext>` — the storage rules check both folders. */
export function memoryPath(celebrationId: string, userId: string, type: string): string {
  const ext = type === "image/png" ? "png" : type === "image/webp" ? "webp" : "jpg";
  return `${celebrationId}/${userId}/${crypto.randomUUID()}.${ext}`;
}

export const memoryAlbumsQuery = () => queryOptions({
  queryKey: ["memory-albums"],
  queryFn: async (): Promise<MemoryAlbumSummary[]> => {
    const { data, error } = await supabase.rpc("my_memory_albums");
    if (error) throw error;
    return (data as unknown as MemoryAlbumSummary[]) ?? [];
  },
});

export const memoryAlbumQuery = (id: string) => queryOptions({
  queryKey: ["memory-album", id],
  refetchInterval: 30_000,
  queryFn: async (): Promise<MemoryAlbum | null> => {
    if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
    const { data, error } = await supabase.rpc("memory_album", { _cid: id });
    if (error) throw error;
    const album = (data as unknown as MemoryAlbum | null) ?? null;
    return album;
  },
});

export async function signMemoryUrls(paths: string[]): Promise<Record<string, string>> {
  if (paths.length === 0) return {};
  const { data } = await supabase.storage.from(MEMORY_BUCKET).createSignedUrls(paths, 3600);
  const out: Record<string, string> = {};
  for (const r of data ?? []) if (r.path && r.signedUrl) out[r.path] = r.signedUrl;
  return out;
}
