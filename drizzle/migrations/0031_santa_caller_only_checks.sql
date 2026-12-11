CREATE OR REPLACE FUNCTION public.ss_i_give_to(_receiver uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.ss_assignments a JOIN public.ss_participants p ON p.id = a.giver_id
                 WHERE a.receiver_id = _receiver AND p.user_id = auth.uid()) $$;
CREATE OR REPLACE FUNCTION public.ss_is_mine(_participant uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.ss_participants WHERE id = _participant AND user_id = auth.uid()) $$;
REVOKE EXECUTE ON FUNCTION public.ss_i_give_to(uuid), public.ss_is_mine(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.ss_i_give_to(uuid), public.ss_is_mine(uuid) TO authenticated;

DROP POLICY IF EXISTS "Only the giver reads the assignment" ON public.ss_assignments;
CREATE POLICY "Only the giver reads the assignment" ON public.ss_assignments FOR SELECT TO authenticated
  USING (public.ss_is_mine(giver_id));
DROP POLICY IF EXISTS "Own wishlist or my recipient's" ON public.ss_wishlist_items;
CREATE POLICY "Own wishlist or my recipient's" ON public.ss_wishlist_items FOR SELECT TO authenticated
  USING (public.ss_is_mine(participant_id) OR public.ss_i_give_to(participant_id));
DROP POLICY IF EXISTS "Write own wishlist" ON public.ss_wishlist_items;
CREATE POLICY "Write own wishlist" ON public.ss_wishlist_items FOR INSERT TO authenticated
  WITH CHECK (public.ss_is_mine(participant_id));
DROP POLICY IF EXISTS "Update own wishlist" ON public.ss_wishlist_items;
CREATE POLICY "Update own wishlist" ON public.ss_wishlist_items FOR UPDATE TO authenticated
  USING (public.ss_is_mine(participant_id)) WITH CHECK (public.ss_is_mine(participant_id));
DROP POLICY IF EXISTS "Delete own wishlist" ON public.ss_wishlist_items;
CREATE POLICY "Delete own wishlist" ON public.ss_wishlist_items FOR DELETE TO authenticated
  USING (public.ss_is_mine(participant_id));

REVOKE EXECUTE ON FUNCTION public.ss_gives_to(uuid, uuid), public.ss_participant_user(uuid) FROM public, anon, authenticated;