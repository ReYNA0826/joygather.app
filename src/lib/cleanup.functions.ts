import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { setResponseHeader } from "@tanstack/react-start/server";

export const cleanDeletedPhotos = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  setResponseHeader("Cache-Control", "private, no-store");
  // Only jobs made by the database on an actual deletion, owned by the authenticated caller.
  const { data: jobs, error } = await context.supabase.from("photo_cleanup_jobs").select("id,bucket,folder").eq("owner_id", context.userId).order("created_at").limit(10);
  if (error) throw new Error("cleanup_unavailable");
  if (!jobs?.length) return { completed: 0 };
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  let completed = 0;
  for (const job of jobs) {
    if (!["celebration-memories", "we-photos"].includes(job.bucket) || !/^[0-9a-f-]{36}$/i.test(job.folder)) continue;
    try {
      const storage = supabaseAdmin.storage.from(job.bucket);
      const paths: string[] = [];
      async function collect(folder: string, depth: number) {
        if (depth > 5 || paths.length > 10_000) throw new Error("cleanup_too_large");
        for (let offset = 0; ; offset += 100) {
          const { data, error: listError } = await storage.list(folder, { limit: 100, offset, sortBy: { column: "name", order: "asc" } });
          if (listError) throw new Error("cleanup_list_failed");
          for (const object of data ?? []) {
            if (object.name.includes("/") || object.name === ".." || object.name === ".") throw new Error("cleanup_invalid_path");
            const path = `${folder}/${object.name}`;
            if (object.id) paths.push(path); else await collect(path, depth + 1);
          }
          if (!data || data.length < 100) break;
        }
      }
      await collect(job.folder, 0);
      for (let i = 0; i < paths.length; i += 100) {
        const { error: removeError } = await storage.remove(paths.slice(i, i + 100));
        if (removeError) throw new Error("cleanup_remove_failed");
      }
      const { error: deleteError } = await supabaseAdmin.from("photo_cleanup_jobs").delete().eq("id", job.id).eq("owner_id", context.userId);
      if (deleteError) throw new Error("cleanup_job_failed");
      completed++;
    } catch { /* The durable job remains for retry; don't claim deletion. */ }
  }
  return { completed };
});
