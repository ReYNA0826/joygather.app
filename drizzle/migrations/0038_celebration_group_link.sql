-- Group link: one shareable link per celebration (for a WhatsApp group, a flyer, a QR on the door).
-- Whoever opens it writes their name and replies; that creates a guest row (source = 'open_link')
-- with its own personal /i/ link, so they can change the reply later. Per-guest links keep working.
-- The link code lives in its own table that no client role can read; hosts reach it only through
-- the gl_* functions below, and visitors only through get_group_invitation / submit_group_rsvp.

ALTER TABLE public.celebration_guests ADD COLUMN source text NOT NULL DEFAULT 'host'
  CHECK (source IN ('host', 'open_link'));

CREATE TABLE public.celebration_group_links (
  celebration_id uuid PRIMARY KEY REFERENCES public.celebrations(id) ON DELETE CASCADE,
  token text NOT NULL UNIQUE,
  active boolean NOT NULL DEFAULT true,
  max_plus_ones int NOT NULL DEFAULT 0 CHECK (max_plus_ones BETWEEN 0 AND 20),
  max_guests int CHECK (max_guests IS NULL OR max_guests BETWEEN 1 AND 1000),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.celebration_group_links ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.celebration_group_links FROM public, anon, authenticated;
GRANT ALL ON public.celebration_group_links TO service_role;

-- Single-line fields (name, email, phone): runs of spaces/control characters become one space, trimmed, capped; '' becomes NULL.
CREATE OR REPLACE FUNCTION public.gl_clean(_t text, _max int) RETURNS text
LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  SELECT nullif(left(btrim(regexp_replace(coalesce(_t, ''), '[\s\x00-\x1F\x7F]+', ' ', 'g')), _max), '')
$$;

CREATE OR REPLACE FUNCTION public.gl_used(_celebration_id uuid) RETURNS int
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT count(*)::int FROM public.celebration_guests WHERE celebration_id = _celebration_id AND source = 'open_link'
$$;

-- Host view of the group link (NULL when none was created yet).
CREATE OR REPLACE FUNCTION public.gl_status(_celebration_id uuid) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE l public.celebration_group_links;
BEGIN
  IF NOT public.is_celebration_host(_celebration_id, auth.uid()) THEN
    RAISE EXCEPTION 'not allowed' USING ERRCODE = '42501';
  END IF;
  SELECT * INTO l FROM public.celebration_group_links WHERE celebration_id = _celebration_id;
  IF l.celebration_id IS NULL THEN RETURN NULL; END IF;
  RETURN jsonb_build_object('token', l.token, 'active', l.active, 'max_plus_ones', l.max_plus_ones,
    'max_guests', l.max_guests, 'used', public.gl_used(_celebration_id));
END; $$;

-- Create the link, or replace its code (the old link stops working at once). Returns the new code.
CREATE OR REPLACE FUNCTION public.gl_create(_celebration_id uuid) RETURNS text
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = public, extensions AS $$
DECLARE tok text := encode(extensions.gen_random_bytes(24), 'hex');
BEGIN
  IF NOT public.is_celebration_host(_celebration_id, auth.uid()) THEN
    RAISE EXCEPTION 'not allowed' USING ERRCODE = '42501';
  END IF;
  INSERT INTO public.celebration_group_links (celebration_id, token) VALUES (_celebration_id, tok)
  ON CONFLICT (celebration_id) DO UPDATE SET token = excluded.token, active = true, updated_at = now();
  RETURN tok;
END; $$;

-- Turn the link on/off and set limits. _max_guests NULL or 0 = no cap.
CREATE OR REPLACE FUNCTION public.gl_update(_celebration_id uuid, _active boolean, _max_plus_ones int, _max_guests int) RETURNS void
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.is_celebration_host(_celebration_id, auth.uid()) THEN
    RAISE EXCEPTION 'not allowed' USING ERRCODE = '42501';
  END IF;
  UPDATE public.celebration_group_links SET
    active = coalesce(_active, active),
    max_plus_ones = least(greatest(coalesce(_max_plus_ones, max_plus_ones), 0), 20),
    max_guests = CASE WHEN _max_guests IS NULL OR _max_guests <= 0 THEN NULL ELSE least(_max_guests, 1000) END,
    updated_at = now()
  WHERE celebration_id = _celebration_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'no link' USING ERRCODE = 'P0002'; END IF;
END; $$;

-- Public invitation facts for a valid, active group link. Never the guest list.
CREATE OR REPLACE FUNCTION public.get_group_invitation(_token text) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE l public.celebration_group_links; r jsonb;
BEGIN
  IF _token IS NULL OR _token !~ '^[0-9a-f]{48}$' THEN RETURN NULL; END IF;
  SELECT * INTO l FROM public.celebration_group_links WHERE token = _token AND active;
  IF l.celebration_id IS NULL THEN RETURN NULL; END IF;
  SELECT jsonb_build_object(
    'celebration', jsonb_build_object(
      'title', c.title, 'celebration_type', c.celebration_type, 'starts_at', c.starts_at, 'timezone', c.timezone,
      'location_kind', c.location_kind, 'location_text', c.location_text, 'location_url', c.location_url,
      'description', c.description, 'cover_path', c.cover_path, 'dress_code', c.dress_code,
      'agenda', coalesce((SELECT jsonb_agg(jsonb_build_object('starts_at', a.starts_at, 'title', a.title, 'description', a.description) ORDER BY a.sort, a.starts_at)
                          FROM public.celebration_agenda a WHERE a.celebration_id = c.id), '[]'::jsonb)),
    'design', (SELECT i.published FROM public.celebration_invitations i WHERE i.celebration_id = c.id),
    'max_plus_ones', l.max_plus_ones,
    'full', l.max_guests IS NOT NULL AND public.gl_used(c.id) >= l.max_guests
  ) INTO r FROM public.celebrations c WHERE c.id = l.celebration_id;
  RETURN r;
END; $$;

-- Reply through the group link. Returns {"result":"ok","token":"<personal /i/ token>"} or
-- {"result":"invalid|rate_limited|invalid_status|name|email|taken|full"}.
CREATE OR REPLACE FUNCTION public.submit_group_rsvp(_token text, _name text, _email text, _phone text, _status text,
  _plus_ones int, _dietary_notes text, _bringing text, _message text) RETURNS jsonb
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = public, extensions AS $$
DECLARE l public.celebration_group_links; _calls int; _nm text; _em text; _gid uuid; _starts timestamptz; _personal text;
BEGIN
  IF _token IS NULL OR _token !~ '^[0-9a-f]{48}$' THEN RETURN jsonb_build_object('result', 'invalid'); END IF;
  SELECT * INTO l FROM public.celebration_group_links WHERE token = _token AND active FOR UPDATE;
  IF l.celebration_id IS NULL THEN RETURN jsonb_build_object('result', 'invalid'); END IF;

  INSERT INTO public.rsvp_rate_limits (token_hash, window_start, calls)
  VALUES (public.hash_invite_token('group:' || _token), date_trunc('minute', now()), 1)
  ON CONFLICT (token_hash, window_start) DO UPDATE SET calls = public.rsvp_rate_limits.calls + 1
  RETURNING calls INTO _calls;
  IF _calls > 15 THEN RETURN jsonb_build_object('result', 'rate_limited'); END IF;

  IF _status IS NULL OR _status NOT IN ('yes', 'no', 'maybe') THEN RETURN jsonb_build_object('result', 'invalid_status'); END IF;
  _nm := public.gl_clean(_name, 100);
  IF _nm IS NULL THEN RETURN jsonb_build_object('result', 'name'); END IF;
  _em := lower(public.gl_clean(_email, 255));
  IF _em IS NOT NULL AND _em !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' THEN RETURN jsonb_build_object('result', 'email'); END IF;
  IF EXISTS (SELECT 1 FROM public.celebration_guests WHERE celebration_id = l.celebration_id AND source = 'open_link' AND lower(name) = lower(_nm)) THEN
    RETURN jsonb_build_object('result', 'taken');
  END IF;
  IF l.max_guests IS NOT NULL AND public.gl_used(l.celebration_id) >= l.max_guests THEN
    RETURN jsonb_build_object('result', 'full');
  END IF;

  INSERT INTO public.celebration_guests (celebration_id, name, email, phone, plus_ones_allowed, source)
  VALUES (l.celebration_id, _nm, _em, public.gl_clean(_phone, 40), l.max_plus_ones, 'open_link') RETURNING id INTO _gid;

  SELECT c.starts_at INTO _starts FROM public.celebrations c WHERE c.id = l.celebration_id;
  _personal := encode(extensions.gen_random_bytes(32), 'hex');
  INSERT INTO public.guest_invite_tokens (guest_id, token_hash, expires_at)
  VALUES (_gid, public.hash_invite_token(_personal), greatest(now() + interval '30 days', _starts + interval '7 days'));

  -- The existing RSVP trigger notifies the hosts.
  INSERT INTO public.invitation_responses (guest_id, status, plus_ones, dietary_notes, bringing, message, responded_at)
  VALUES (_gid, _status,
    CASE WHEN _status = 'no' THEN 0 ELSE least(greatest(coalesce(_plus_ones, 0), 0), l.max_plus_ones) END,
    nullif(left(btrim(coalesce(_dietary_notes, '')), 300), ''), nullif(left(btrim(coalesce(_bringing, '')), 200), ''),
    nullif(left(btrim(coalesce(_message, '')), 500), ''), now());

  RETURN jsonb_build_object('result', 'ok', 'token', _personal);
END; $$;

REVOKE EXECUTE ON FUNCTION public.gl_clean(text, int), public.gl_used(uuid), public.gl_status(uuid), public.gl_create(uuid),
  public.gl_update(uuid, boolean, int, int), public.get_group_invitation(text),
  public.submit_group_rsvp(text, text, text, text, text, int, text, text, text) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.gl_status(uuid), public.gl_create(uuid), public.gl_update(uuid, boolean, int, int) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_group_invitation(text), public.submit_group_rsvp(text, text, text, text, text, int, text, text, text)
  TO anon, authenticated, service_role;
