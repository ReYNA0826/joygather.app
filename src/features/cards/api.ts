import { queryOptions } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { Json } from '@/integrations/supabase/types';
import { readSharedCard } from './cards.functions';
import type { CardDesign } from './schema';
export const cardsQuery = () => queryOptions({ queryKey: ['cards'], queryFn: async () => {
  const r = await supabase.from('magic_cards').select('*').order('updated_at', { ascending: false });
  if (r.error) throw r.error; return r.data;
}});
export const cardQuery = (id: string) => queryOptions({ queryKey: ['cards', id], queryFn: async () => {
  const r = await supabase.from('magic_cards').select('*').eq('id', id).single();
  if (r.error) throw r.error; return r.data;
}});
export const sharedCardQuery = (token: string) => queryOptions({ queryKey: ['shared-card', token], retry: false, staleTime: 0,
  queryFn: () => /^[a-f0-9]{64}$/.test(token) ? readSharedCard({ data: { token } }) : Promise.resolve(null),
});
export async function saveCard(id: string | null, design: CardDesign) {
  const r = await supabase.rpc('mc_save', { _id: id as unknown as string, _draft: design as unknown as Json });
  if (r.error) throw r.error; return r.data;
}
