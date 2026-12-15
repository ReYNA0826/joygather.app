-- Secret Santa: let the organizer see who has already opened their draw (never the pair itself).
-- A row is written only when a participant opens their own reveal; no client role can read the table.

CREATE TABLE public.ss_reveal_views (
  participant_id uuid PRIMARY KEY REFERENCES public.ss_participants(id) ON DELETE CASCADE,
  first_seen_at timestamptz NOT NULL DEFAULT now(),
  last_seen_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.ss_reveal_views ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.ss_reveal_views FROM public, anon, authenticated;
GRANT ALL ON public.ss_reveal_views TO service_role;

-- Internal: record that this participant opened the current draw. A view from before a redraw starts over.
CREATE OR REPLACE FUNCTION public.ss_record_seen(_participant uuid) RETURNS void
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = public AS $$
DECLARE g public.ss_groups;
BEGIN
  SELECT gr.* INTO g FROM public.ss_participants p JOIN public.ss_groups gr ON gr.id = p.group_id WHERE p.id = _participant;
  IF g.id IS NULL OR g.status <> 'drawn' THEN RETURN; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.ss_assignments a WHERE a.giver_id = _participant) THEN RETURN; END IF;
  INSERT INTO public.ss_reveal_views AS v (participant_id) VALUES (_participant)
  ON CONFLICT (participant_id) DO UPDATE SET
    first_seen_at = CASE WHEN g.drawn_at IS NOT NULL AND v.first_seen_at < g.drawn_at THEN now() ELSE v.first_seen_at END,
    last_seen_at = now();
END; $$;

-- Participant with an account opens their own reveal.
CREATE OR REPLACE FUNCTION public.ss_mark_seen(_group uuid) RETURNS void
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = public AS $$
DECLARE pid uuid;
BEGIN
  IF auth.uid() IS NULL THEN RETURN; END IF;
  SELECT p.id INTO pid FROM public.ss_participants p WHERE p.group_id = _group AND p.user_id = auth.uid();
  IF pid IS NOT NULL THEN PERFORM public.ss_record_seen(pid); END IF;
END; $$;

-- Guest opens their own reveal through their private link.
CREATE OR REPLACE FUNCTION public.ss_guest_mark_seen(_token text) RETURNS void
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = public AS $$
DECLARE p public.ss_participants;
BEGIN
  p := public.ss_guest_participant(_token);
  IF p.id IS NOT NULL THEN PERFORM public.ss_record_seen(p.id); END IF;
END; $$;

-- Organizer: {participant_id: first time they opened the current draw}. Only who and when, never whom they got.
CREATE OR REPLACE FUNCTION public.ss_seen_status(_group uuid) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT CASE WHEN public.is_ss_organizer(_group, auth.uid()) THEN
    (SELECT coalesce(jsonb_object_agg(p.id, v.first_seen_at), '{}'::jsonb)
     FROM public.ss_participants p
     JOIN public.ss_groups g ON g.id = p.group_id
     JOIN public.ss_reveal_views v ON v.participant_id = p.id
     WHERE p.group_id = _group AND g.status = 'drawn' AND (g.drawn_at IS NULL OR v.first_seen_at >= g.drawn_at))
  ELSE NULL END $$;

REVOKE EXECUTE ON FUNCTION public.ss_record_seen(uuid) FROM public, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.ss_mark_seen(uuid), public.ss_guest_mark_seen(text), public.ss_seen_status(uuid) FROM public;
REVOKE EXECUTE ON FUNCTION public.ss_mark_seen(uuid), public.ss_seen_status(uuid) FROM anon;
GRANT EXECUTE ON FUNCTION public.ss_guest_mark_seen(text) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.ss_mark_seen(uuid), public.ss_seen_status(uuid) TO authenticated, service_role;
