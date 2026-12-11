CREATE INDEX IF NOT EXISTS celebration_guests_user_id_idx ON public.celebration_guests(user_id);

CREATE OR REPLACE FUNCTION public.claim_invitation(_token text) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _gid uuid; _owner uuid; _uid uuid := auth.uid();
BEGIN
  IF _uid IS NULL OR coalesce((auth.jwt()->>'is_anonymous')::boolean, false) THEN RETURN 'auth'; END IF;
  IF _token IS NULL OR char_length(_token) <> 64 THEN RETURN 'invalid'; END IF;
  SELECT guest_id INTO _gid FROM public.guest_invite_tokens
   WHERE token_hash = public.hash_invite_token(_token) AND revoked_at IS NULL AND expires_at > now();
  IF _gid IS NULL THEN RETURN 'invalid'; END IF;
  SELECT user_id INTO _owner FROM public.celebration_guests WHERE id = _gid FOR UPDATE;
  IF _owner = _uid THEN RETURN 'ok'; END IF;
  IF _owner IS NOT NULL THEN RETURN 'taken'; END IF;
  UPDATE public.celebration_guests SET user_id = _uid WHERE id = _gid;
  RETURN 'ok';
END $$;

CREATE OR REPLACE FUNCTION public.invitation_claim_state(_token text) RETURNS text
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE _owner uuid; _gid uuid;
BEGIN
  IF auth.uid() IS NULL OR _token IS NULL OR char_length(_token) <> 64 THEN RETURN 'none'; END IF;
  SELECT t.guest_id, g.user_id INTO _gid, _owner FROM public.guest_invite_tokens t JOIN public.celebration_guests g ON g.id = t.guest_id
   WHERE t.token_hash = public.hash_invite_token(_token) AND t.revoked_at IS NULL AND t.expires_at > now();
  IF _gid IS NULL THEN RETURN 'none'; END IF;
  RETURN CASE WHEN _owner IS NULL THEN 'free' WHEN _owner = auth.uid() THEN 'mine' ELSE 'taken' END;
END $$;

CREATE OR REPLACE FUNCTION public.my_invitations() RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT coalesce(jsonb_agg(jsonb_build_object(
    'guest_id', g.id, 'guest_name', g.name, 'title', c.title, 'starts_at', c.starts_at, 'timezone', c.timezone,
    'location_kind', c.location_kind, 'location_text', c.location_text, 'dress_code', c.dress_code,
    'status', coalesce(r.status, 'pending')) ORDER BY c.starts_at), '[]'::jsonb)
  FROM public.celebration_guests g
  JOIN public.celebrations c ON c.id = g.celebration_id
  LEFT JOIN public.invitation_responses r ON r.guest_id = g.id
  WHERE auth.uid() IS NOT NULL AND g.user_id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.my_rsvp(_guest_id uuid, _status text) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL OR _status NOT IN ('yes','no','maybe') THEN RETURN 'invalid'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.celebration_guests WHERE id = _guest_id AND user_id = auth.uid()) THEN RETURN 'invalid'; END IF;
  INSERT INTO public.invitation_responses(guest_id, status, plus_ones, responded_at)
  VALUES (_guest_id, _status, 0, now())
  ON CONFLICT (guest_id) DO UPDATE SET status = excluded.status,
    plus_ones = CASE WHEN excluded.status = 'no' THEN 0 ELSE invitation_responses.plus_ones END, responded_at = now();
  RETURN 'ok';
END $$;

CREATE OR REPLACE FUNCTION public.unclaim_invitation(_guest_id uuid) RETURNS void
LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  UPDATE public.celebration_guests SET user_id = NULL WHERE id = _guest_id AND user_id = auth.uid() AND auth.uid() IS NOT NULL;
$$;

REVOKE EXECUTE ON FUNCTION public.claim_invitation(text), public.invitation_claim_state(text), public.my_invitations(), public.my_rsvp(uuid,text), public.unclaim_invitation(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.claim_invitation(text), public.invitation_claim_state(text), public.my_invitations(), public.my_rsvp(uuid,text), public.unclaim_invitation(uuid) TO authenticated, service_role;