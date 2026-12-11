import { createServerFn } from "@tanstack/react-start";
import { setResponseHeader } from "@tanstack/react-start/server";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";

/** Everything the signed-in user owns or wrote, read with their own permissions (RLS). */
export const exportMyData = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  setResponseHeader("Cache-Control", "private, no-store");
  const sb = context.supabase; const uid = context.userId;
  const pick = async (table: string, col: string) => {
    const { data, error } = await sb.from(table as never).select("*").eq(col, uid);
    if (error) throw new Error("export_failed");
    return data ?? [];
  };
  const celebrations = await pick("celebrations", "owner_id");
  const ids = (celebrations as { id: string }[]).map((c) => c.id);
  const sub = async (table: string) => {
    if (!ids.length) return [];
    const { data, error } = await sb.from(table as never).select("*").in("celebration_id", ids);
    if (error) throw new Error("export_failed");
    return data ?? [];
  };
  return {
    exported_at: new Date().toISOString(),
    account: { id: uid, email: (context.claims as { email?: string }).email ?? null },
    profile: await pick("profiles", "id"),
    celebrations, guests: await sub("celebration_guests"), agenda: await sub("celebration_agenda"), tasks: await sub("celebration_tasks"),
    secret_santa_groups: await pick("ss_groups", "owner_id"), secret_santa_memberships: await pick("ss_participants", "user_id"),
    magic_cards: await pick("magic_cards", "owner_id"), memories: await pick("celebration_memories", "author_id"),
    wishes: await pick("jg_wishes", "author_id"), capsule_entries: await pick("jg_capsule_entries", "author_id"),
    white_elephant_games: await pick("we_games", "owner_id"), trivia_games: await pick("tq_games", "owner_id"),
    bingo_games: await pick("bg_games", "owner_id"), party_games: await pick("pg_games", "owner_id"),
    notifications: await pick("notifications", "user_id"), subscription: await pick("billing_entitlements", "user_id"),
  };
});

/** Permanently erases the caller's account. Only the caller; confirmation word required. */
export const deleteMyAccount = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator((i) => z.object({ confirm: z.enum(["ELIMINAR", "DELETE"]) }).parse(i))
  .handler(async ({ context }) => {
    setResponseHeader("Cache-Control", "private, no-store");
    const uid = context.userId;
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    // Private files under folders owned by this user.
    const { data: cards } = await supabaseAdmin.from("magic_cards").select("id").eq("owner_id", uid);
    const { data: cels } = await supabaseAdmin.from("celebrations").select("id").eq("owner_id", uid);
    const { data: games } = await supabaseAdmin.from("we_games").select("id").eq("owner_id", uid);
    const { data: mems } = await supabaseAdmin.from("celebration_memories").select("photo_path").eq("author_id", uid);
    const removeFolder = async (bucket: string, folder: string) => {
      const st = supabaseAdmin.storage.from(bucket);
      const walk = async (f: string, d: number): Promise<string[]> => {
        if (d > 4) return [];
        const { data } = await st.list(f, { limit: 1000 });
        const out: string[] = [];
        for (const o of data ?? []) { const p = `${f}/${o.name}`; if (o.id) out.push(p); else out.push(...await walk(p, d + 1)); }
        return out;
      };
      const paths = await walk(folder, 0);
      for (let i = 0; i < paths.length; i += 100) await st.remove(paths.slice(i, i + 100));
    };
    await removeFolder("magic-card-media", uid);
    for (const c of cards ?? []) await removeFolder("magic-card-media", c.id);
    for (const c of cels ?? []) { await removeFolder("celebration-memories", c.id); await removeFolder("celebration-covers", c.id); }
    for (const g of games ?? []) await removeFolder("we-photos", g.id);
    const own = (mems ?? []).map((m) => m.photo_path).filter(Boolean) as string[];
    if (own.length) await supabaseAdmin.storage.from("celebration-memories").remove(own);
    await supabaseAdmin.rpc("account_erase_ai", { _user: uid });
    const { error } = await supabaseAdmin.rpc("account_erase_data", { _user: uid });
    if (error) throw new Error("delete_failed");
    const del = await supabaseAdmin.auth.admin.deleteUser(uid);
    if (del.error) throw new Error("delete_failed");
    return { deleted: true };
  });
