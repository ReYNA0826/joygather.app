DROP POLICY "Hosts read celebration" ON public.celebrations;
CREATE POLICY "Hosts read celebration" ON public.celebrations FOR SELECT TO authenticated
  USING (owner_id = auth.uid() OR public.is_celebration_host(id, auth.uid()));