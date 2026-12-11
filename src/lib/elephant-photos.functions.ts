import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const token = z.string().regex(/^[0-9a-f]{64}$/);

/** Saves the opener's photo of a gift. The seat key is checked in the database before anything is stored. */
export const uploadGiftPhoto = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ token, giftId: z.string().uuid(), dataUrl: z.string().max(2_800_000).startsWith("data:image/jpeg;base64,") }).parse(d))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: gameId } = await supabaseAdmin.rpc("we_photo_target", { _token: data.token, _gift: data.giftId });
    if (!gameId) return { ok: false as const, error: "forbidden" };
    const bytes = Uint8Array.from(atob(data.dataUrl.slice("data:image/jpeg;base64,".length)), (c) => c.charCodeAt(0));
    if (bytes.length > 2_000_000) return { ok: false as const, error: "too_big" };
    const path = `${gameId}/${data.giftId}-${crypto.randomUUID()}.jpg`;
    const up = await supabaseAdmin.storage.from("we-photos").upload(path, bytes, { contentType: "image/jpeg" });
    if (up.error) { console.error("we photo upload", up.error.message); return { ok: false as const, error: "upload" }; }
    await supabaseAdmin.rpc("we_set_photo", { _gift: data.giftId, _path: path });
    return { ok: true as const };
  });

/** Short-lived links to the photos of a game, only for someone holding a seat key in that game. */
export const giftPhotoUrls = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ token }).parse(d))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: snap } = await supabaseAdmin.rpc("we_state", { _token: data.token });
    const gameId = (snap as { game?: { id?: string } } | null)?.game?.id;
    if (!gameId) return {} as Record<string, string>;
    const { data: rows } = await supabaseAdmin.from("we_gifts").select("id, photo_path").eq("game_id", gameId).not("photo_path", "is", null);
    const out: Record<string, string> = {};
    for (const r of rows ?? []) {
      if (!r.photo_path) continue;
      const s = await supabaseAdmin.storage.from("we-photos").createSignedUrl(r.photo_path, 3600);
      if (s.data?.signedUrl) out[r.id] = s.data.signedUrl;
    }
    return out;
  });
