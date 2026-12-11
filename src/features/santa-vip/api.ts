import { queryOptions, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import { parseProgram, parseScene, videoPath, type Program, type Scene } from "./program";

const BUCKET = "santa-vip";

function must<T>(res: { data: T; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data;
}

export const programQuery = (ownerId: string) =>
  queryOptions({
    queryKey: ["santa-vip", ownerId, "program"],
    queryFn: async (): Promise<Program | null> => {
      const row = must(
        await supabase
          .from("santa_vip_content")
          .select("data")
          .eq("owner_id", ownerId)
          .eq("key", "program")
          .maybeSingle(),
      );
      return row ? parseProgram(row.data) : null;
    },
  });

/** The TV polls this every second; the control room reads it to show what is on screen. */
export const showQuery = (ownerId: string, poll = 0) =>
  queryOptions({
    queryKey: ["santa-vip", ownerId, "show"],
    refetchInterval: poll || false,
    refetchIntervalInBackground: true,
    retry: 1,
    queryFn: async (): Promise<{ scene: Scene; revision: number }> => {
      const row = must(
        await supabase
          .from("santa_vip_show")
          .select("scene,revision")
          .eq("owner_id", ownerId)
          .maybeSingle(),
      );
      return row
        ? { scene: parseScene(row.scene), revision: row.revision }
        : { scene: { kind: "idle" }, revision: 0 };
    },
  });

export const giftsQuery = (ownerId: string) =>
  queryOptions({
    queryKey: ["santa-vip", ownerId, "gifts"],
    queryFn: async () =>
      must(
        await supabase
          .from("santa_vip_gifts")
          .select("*")
          .eq("owner_id", ownerId)
          .order("gift_number"),
      ),
  });

export const videosQuery = (ownerId: string) =>
  queryOptions({
    queryKey: ["santa-vip", ownerId, "videos"],
    queryFn: async () => {
      const files = must(await supabase.storage.from(BUCKET).list(ownerId, { limit: 100 }));
      return new Set((files ?? []).map((f) => f.name.replace(/\.mp4$/, "")));
    },
  });

export async function signedVideoUrl(ownerId: string, slot: string) {
  const res = await supabase.storage
    .from(BUCKET)
    .createSignedUrl(videoPath(ownerId, slot), 60 * 60 * 6);
  if (res.error) throw new Error(res.error.message);
  return res.data.signedUrl;
}

export function useShowScene(ownerId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (scene: Scene) => {
      must(
        await supabase
          .from("santa_vip_show")
          .upsert({ owner_id: ownerId, scene: scene as unknown as Json })
          .select("owner_id")
          .single(),
      );
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["santa-vip", ownerId, "show"] }),
  });
}

export function useImportProgram(ownerId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (raw: unknown) => {
      const program = parseProgram(raw);
      if (!program) throw new Error("invalid_program");
      must(
        await supabase
          .from("santa_vip_content")
          .upsert({
            owner_id: ownerId,
            key: "program",
            data: program as unknown as Json,
            updated_at: new Date().toISOString(),
          })
          .select("key")
          .single(),
      );
      return program;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["santa-vip", ownerId, "program"] }),
  });
}

export function useUploadVideo(ownerId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ slot, file }: { slot: string; file: File }) => {
      const res = await supabase.storage.from(BUCKET).upload(videoPath(ownerId, slot), file, {
        upsert: true,
        contentType: file.type || "video/mp4",
      });
      if (res.error) throw new Error(res.error.message);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["santa-vip", ownerId, "videos"] }),
  });
}

export function useSaveGift(ownerId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (g: {
      gift_number: number;
      gift_name: string;
      gift_description: string | null;
    }) => {
      must(
        await supabase
          .from("santa_vip_gifts")
          .upsert({ owner_id: ownerId, ...g }, { onConflict: "owner_id,gift_number" })
          .select("id")
          .single(),
      );
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["santa-vip", ownerId, "gifts"] }),
  });
}

export function useDeleteGift(ownerId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      must(
        await supabase
          .from("santa_vip_gifts")
          .delete()
          .eq("id", id)
          .eq("owner_id", ownerId)
          .select("id"),
      );
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["santa-vip", ownerId, "gifts"] }),
  });
}

/** Marks a gift as revealed (once) and puts it on the Santa screen. */
export function useRevealGift(ownerId: string) {
  const qc = useQueryClient();
  const show = useShowScene(ownerId);
  return useMutation({
    mutationFn: async (g: {
      id: string;
      gift_number: number;
      gift_name: string;
      gift_description: string | null;
    }) => {
      must(
        await supabase
          .from("santa_vip_gifts")
          .update({ revealed_at: new Date().toISOString() })
          .eq("id", g.id)
          .eq("owner_id", ownerId)
          .is("revealed_at", null)
          .select("id"),
      );
      await show.mutateAsync({
        kind: "gift",
        number: g.gift_number,
        name: g.gift_name,
        description: g.gift_description,
      });
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["santa-vip", ownerId, "gifts"] }),
  });
}
