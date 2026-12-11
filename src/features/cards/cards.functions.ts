import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { parseCard } from './schema';
import type { Json } from '@/integrations/supabase/types';
export const readSharedCard = createServerFn({ method: 'POST' })
  .inputValidator((d) => z.object({ token: z.string().regex(/^[a-f0-9]{64}$/) }).parse(d))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const { data: raw, error } = await supabaseAdmin.rpc('mc_read', { _token: data.token });
    if (error) throw new Error('card_unavailable');
    const design = parseCard(raw);
    if (!design) return null;
    let mediaUrl: string | null = null;
    if (design.mediaPath) {
      const signed = await supabaseAdmin.storage.from('magic-card-media').createSignedUrl(design.mediaPath, 60);
      mediaUrl = signed.data?.signedUrl ?? null;
    }
    return { design: { ...design, mediaPath: '' }, mediaUrl };
  });
export const deleteCard = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: card } = await context.supabase.from('magic_cards').select('id').eq('id', data.id).eq('owner_id', context.userId).maybeSingle();
    if (!card) throw new Error('forbidden');
    const prefix = `${context.userId}/${data.id}`;
    // Owner-scoped storage access; never delete another user's files.
    for (;;) {
      const listed = await context.supabase.storage.from('magic-card-media').list(prefix, { limit: 100 });
      if (listed.error) throw new Error('media_cleanup_failed');
      if (!listed.data?.length) break;
      const removed = await context.supabase.storage.from('magic-card-media').remove(listed.data.map(f => `${prefix}/${f.name}`));
      if (removed.error) throw new Error('media_cleanup_failed');
    }
    const result = await context.supabase.rpc('mc_delete', { _id: data.id });
    if (result.error) throw new Error('delete_failed');
    return { ok: true };
  });

export const duplicateCard = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: source } = await context.supabase.from('magic_cards').select('draft').eq('id', data.id).eq('owner_id', context.userId).maybeSingle();
    const design = parseCard(source?.draft);
    if (!design) throw new Error('forbidden');
    const created = await context.supabase.rpc('mc_save', { _id: null as unknown as string, _draft: { ...design, mediaPath: '' } as unknown as Json });
    if (created.error) throw new Error('duplicate_failed');
    const id = created.data;
    if (design.mediaPath) {
      const path = `${context.userId}/${id}/${crypto.randomUUID()}.${design.mediaPath.split('.').pop()}`;
      try {
        if (!design.mediaPath.startsWith(`${context.userId}/${data.id}/`)) throw new Error('forbidden');
        const copy = await context.supabase.storage.from('magic-card-media').copy(design.mediaPath, path);
        if (copy.error) throw new Error('duplicate_failed');
        const saved = await context.supabase.rpc('mc_save', { _id: id, _draft: { ...design, mediaPath: path } as unknown as Json });
        if (saved.error) throw new Error('duplicate_failed');
      } catch (error) {
        await context.supabase.storage.from('magic-card-media').remove([path]);
        await context.supabase.rpc('mc_delete', { _id: id });
        throw error;
      }
    }
    return { id };
  });
