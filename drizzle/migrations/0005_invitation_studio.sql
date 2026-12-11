CREATE TABLE public.celebration_invitations (
  celebration_id uuid PRIMARY KEY REFERENCES public.celebrations(id) ON DELETE CASCADE,
  draft jsonb NOT NULL DEFAULT '{}'::jsonb,
  published jsonb,
  published_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.celebration_invitations TO authenticated;
GRANT ALL ON public.celebration_invitations TO service_role;
ALTER TABLE public.celebration_invitations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Hosts manage invitation design" ON public.celebration_invitations FOR ALL TO authenticated
  USING (public.is_celebration_host(celebration_id, auth.uid()))
  WITH CHECK (public.is_celebration_host(celebration_id, auth.uid()));
CREATE TRIGGER celebration_invitations_updated BEFORE UPDATE ON public.celebration_invitations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.get_invitation_by_token(_token text)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE _gid uuid; _result jsonb;
BEGIN
  IF _token IS NULL OR char_length(_token) <> 64 THEN RETURN NULL; END IF;
  SELECT guest_id INTO _gid FROM public.guest_invite_tokens
  WHERE token_hash = public.hash_invite_token(_token) AND revoked_at IS NULL AND expires_at > now();
  IF _gid IS NULL THEN RETURN NULL; END IF;
  SELECT jsonb_build_object(
    'celebration', jsonb_build_object(
      'title', c.title, 'celebration_type', c.celebration_type, 'starts_at', c.starts_at, 'timezone', c.timezone,
      'location_kind', c.location_kind, 'location_text', c.location_text, 'location_url', c.location_url,
      'description', c.description, 'cover_path', c.cover_path, 'dress_code', c.dress_code,
      'agenda', coalesce((SELECT jsonb_agg(jsonb_build_object('starts_at', a.starts_at, 'title', a.title, 'description', a.description) ORDER BY a.sort, a.starts_at)
                          FROM public.celebration_agenda a WHERE a.celebration_id = c.id), '[]'::jsonb)
    ),
    'design', (SELECT i.published FROM public.celebration_invitations i WHERE i.celebration_id = c.id),
    'guest', jsonb_build_object('name', g.name, 'plus_ones_allowed', g.plus_ones_allowed),
    'response', (SELECT jsonb_build_object('status', r.status, 'plus_ones', r.plus_ones, 'dietary_notes', r.dietary_notes,
                  'bringing', r.bringing, 'message', r.message, 'responded_at', r.responded_at)
                 FROM public.invitation_responses r WHERE r.guest_id = g.id)
  ) INTO _result
  FROM public.celebration_guests g JOIN public.celebrations c ON c.id = g.celebration_id
  WHERE g.id = _gid;
  RETURN _result;
END; $$;