CREATE OR REPLACE FUNCTION public.gen_short_slug()
RETURNS text LANGUAGE sql VOLATILE SET search_path = public, extensions AS $$
  SELECT translate(encode(extensions.gen_random_bytes(9), 'base64'), '+/=', '-_')
$$;

CREATE TABLE public.celebrations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL,
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 120),
  celebration_type text NOT NULL DEFAULT 'other' CHECK (celebration_type IN ('christmas_party','family_dinner','corporate','other')),
  theme_slug text NOT NULL DEFAULT 'christmas',
  starts_at timestamptz NOT NULL,
  timezone text NOT NULL DEFAULT 'America/New_York',
  location_kind text NOT NULL DEFAULT 'physical' CHECK (location_kind IN ('physical','virtual')),
  location_text text CHECK (char_length(location_text) <= 300),
  location_url text CHECK (char_length(location_url) <= 500),
  description text CHECK (char_length(description) <= 2000),
  cover_path text,
  budget_amount numeric(12,2) CHECK (budget_amount IS NULL OR budget_amount >= 0),
  budget_currency text NOT NULL DEFAULT 'USD' CHECK (char_length(budget_currency) = 3),
  expected_guests int CHECK (expected_guests IS NULL OR expected_guests BETWEEN 0 AND 10000),
  dress_code text CHECK (char_length(dress_code) <= 120),
  privacy text NOT NULL DEFAULT 'private' CHECK (privacy IN ('private','link','public')),
  slug text NOT NULL UNIQUE DEFAULT public.gen_short_slug(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX celebrations_owner_idx ON public.celebrations(owner_id);
CREATE INDEX celebrations_starts_idx ON public.celebrations(starts_at);
CREATE TRIGGER celebrations_updated_at BEFORE UPDATE ON public.celebrations FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.celebration_members (
  celebration_id uuid NOT NULL REFERENCES public.celebrations(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  role text NOT NULL CHECK (role IN ('host','cohost')),
  PRIMARY KEY (celebration_id, user_id)
);
CREATE INDEX celebration_members_user_idx ON public.celebration_members(user_id);

CREATE OR REPLACE FUNCTION public.is_celebration_host(_celebration_id uuid, _uid uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.celebration_members WHERE celebration_id = _celebration_id AND user_id = _uid)
$$;
REVOKE EXECUTE ON FUNCTION public.is_celebration_host(uuid, uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.is_celebration_host(uuid, uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.add_owner_as_host()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.celebration_members (celebration_id, user_id, role) VALUES (NEW.id, NEW.owner_id, 'host')
  ON CONFLICT DO NOTHING;
  RETURN NEW;
END; $$;
REVOKE EXECUTE ON FUNCTION public.add_owner_as_host() FROM public, anon, authenticated;
CREATE TRIGGER celebrations_owner_host AFTER INSERT ON public.celebrations FOR EACH ROW EXECUTE FUNCTION public.add_owner_as_host();

GRANT SELECT, INSERT, UPDATE, DELETE ON public.celebrations TO authenticated;
GRANT ALL ON public.celebrations TO service_role;
ALTER TABLE public.celebrations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Hosts read celebration" ON public.celebrations FOR SELECT TO authenticated USING (public.is_celebration_host(id, auth.uid()));
CREATE POLICY "Users create own celebration" ON public.celebrations FOR INSERT TO authenticated WITH CHECK (owner_id = auth.uid());
CREATE POLICY "Hosts update celebration" ON public.celebrations FOR UPDATE TO authenticated USING (public.is_celebration_host(id, auth.uid())) WITH CHECK (public.is_celebration_host(id, auth.uid()));
CREATE POLICY "Owner deletes celebration" ON public.celebrations FOR DELETE TO authenticated USING (owner_id = auth.uid());

-- Owner can't be changed by an update.
CREATE OR REPLACE FUNCTION public.keep_celebration_owner()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.owner_id := OLD.owner_id; NEW.slug := OLD.slug; RETURN NEW; END; $$;
CREATE TRIGGER celebrations_keep_owner BEFORE UPDATE ON public.celebrations FOR EACH ROW EXECUTE FUNCTION public.keep_celebration_owner();

GRANT SELECT, DELETE ON public.celebration_members TO authenticated;
GRANT ALL ON public.celebration_members TO service_role;
ALTER TABLE public.celebration_members ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Hosts read members" ON public.celebration_members FOR SELECT TO authenticated USING (public.is_celebration_host(celebration_id, auth.uid()));
CREATE POLICY "Owner removes cohosts" ON public.celebration_members FOR DELETE TO authenticated
  USING (role = 'cohost' AND EXISTS (SELECT 1 FROM public.celebrations c WHERE c.id = celebration_id AND c.owner_id = auth.uid()));

CREATE TABLE public.celebration_guests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  celebration_id uuid NOT NULL REFERENCES public.celebrations(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 100),
  email text CHECK (char_length(email) <= 255),
  phone text CHECK (char_length(phone) <= 40),
  user_id uuid,
  plus_ones_allowed int NOT NULL DEFAULT 0 CHECK (plus_ones_allowed BETWEEN 0 AND 20),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX celebration_guests_celebration_idx ON public.celebration_guests(celebration_id);
CREATE INDEX celebration_guests_user_idx ON public.celebration_guests(user_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.celebration_guests TO authenticated;
GRANT ALL ON public.celebration_guests TO service_role;
ALTER TABLE public.celebration_guests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Hosts manage guests" ON public.celebration_guests FOR ALL TO authenticated
  USING (public.is_celebration_host(celebration_id, auth.uid())) WITH CHECK (public.is_celebration_host(celebration_id, auth.uid()));

CREATE TABLE public.guest_invite_tokens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  guest_id uuid NOT NULL REFERENCES public.celebration_guests(id) ON DELETE CASCADE,
  token_hash text NOT NULL UNIQUE,
  expires_at timestamptz NOT NULL,
  revoked_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX guest_invite_tokens_guest_idx ON public.guest_invite_tokens(guest_id);
GRANT ALL ON public.guest_invite_tokens TO service_role;
ALTER TABLE public.guest_invite_tokens ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.invitation_responses (
  guest_id uuid PRIMARY KEY REFERENCES public.celebration_guests(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','yes','no','maybe')),
  plus_ones int NOT NULL DEFAULT 0 CHECK (plus_ones BETWEEN 0 AND 20),
  dietary_notes text CHECK (char_length(dietary_notes) <= 300),
  bringing text CHECK (char_length(bringing) <= 200),
  message text CHECK (char_length(message) <= 500),
  responded_at timestamptz
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.invitation_responses TO authenticated;
GRANT ALL ON public.invitation_responses TO service_role;
ALTER TABLE public.invitation_responses ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Hosts manage responses" ON public.invitation_responses FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.celebration_guests g WHERE g.id = guest_id AND public.is_celebration_host(g.celebration_id, auth.uid())))
  WITH CHECK (EXISTS (SELECT 1 FROM public.celebration_guests g WHERE g.id = guest_id AND public.is_celebration_host(g.celebration_id, auth.uid())));

CREATE TABLE public.celebration_agenda (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  celebration_id uuid NOT NULL REFERENCES public.celebrations(id) ON DELETE CASCADE,
  starts_at timestamptz,
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 120),
  description text CHECK (char_length(description) <= 500),
  sort int NOT NULL DEFAULT 0
);
CREATE INDEX celebration_agenda_celebration_idx ON public.celebration_agenda(celebration_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.celebration_agenda TO authenticated;
GRANT ALL ON public.celebration_agenda TO service_role;
ALTER TABLE public.celebration_agenda ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Hosts manage agenda" ON public.celebration_agenda FOR ALL TO authenticated
  USING (public.is_celebration_host(celebration_id, auth.uid())) WITH CHECK (public.is_celebration_host(celebration_id, auth.uid()));

CREATE TABLE public.celebration_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  celebration_id uuid NOT NULL REFERENCES public.celebrations(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 160),
  assignee_guest_id uuid REFERENCES public.celebration_guests(id) ON DELETE SET NULL,
  done boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX celebration_tasks_celebration_idx ON public.celebration_tasks(celebration_id);
CREATE INDEX celebration_tasks_assignee_idx ON public.celebration_tasks(assignee_guest_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.celebration_tasks TO authenticated;
GRANT ALL ON public.celebration_tasks TO service_role;
ALTER TABLE public.celebration_tasks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Hosts manage tasks" ON public.celebration_tasks FOR ALL TO authenticated
  USING (public.is_celebration_host(celebration_id, auth.uid())) WITH CHECK (public.is_celebration_host(celebration_id, auth.uid()));

CREATE TABLE public.rsvp_rate_limits (
  token_hash text NOT NULL,
  window_start timestamptz NOT NULL,
  calls int NOT NULL DEFAULT 0,
  PRIMARY KEY (token_hash, window_start)
);
GRANT ALL ON public.rsvp_rate_limits TO service_role;
ALTER TABLE public.rsvp_rate_limits ENABLE ROW LEVEL SECURITY;

-- Token helpers -------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.hash_invite_token(_token text)
RETURNS text LANGUAGE sql IMMUTABLE SET search_path = public, extensions AS $$
  SELECT encode(extensions.digest(convert_to(_token, 'UTF8'), 'sha256'), 'hex')
$$;

CREATE OR REPLACE FUNCTION public.create_guest_link(_guest_id uuid)
RETURNS text LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = public, extensions AS $$
DECLARE _cid uuid; _starts timestamptz; _token text;
BEGIN
  SELECT g.celebration_id, c.starts_at INTO _cid, _starts
  FROM public.celebration_guests g JOIN public.celebrations c ON c.id = g.celebration_id WHERE g.id = _guest_id;
  IF _cid IS NULL OR NOT public.is_celebration_host(_cid, auth.uid()) THEN
    RAISE EXCEPTION 'not allowed' USING ERRCODE = '42501';
  END IF;
  UPDATE public.guest_invite_tokens SET revoked_at = now() WHERE guest_id = _guest_id AND revoked_at IS NULL;
  _token := encode(extensions.gen_random_bytes(32), 'hex');
  INSERT INTO public.guest_invite_tokens (guest_id, token_hash, expires_at)
  VALUES (_guest_id, public.hash_invite_token(_token), greatest(now() + interval '30 days', _starts + interval '7 days'));
  INSERT INTO public.invitation_responses (guest_id) VALUES (_guest_id) ON CONFLICT DO NOTHING;
  RETURN _token;
END; $$;

CREATE OR REPLACE FUNCTION public.revoke_guest_link(_guest_id uuid)
RETURNS void LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = public AS $$
DECLARE _cid uuid;
BEGIN
  SELECT celebration_id INTO _cid FROM public.celebration_guests WHERE id = _guest_id;
  IF _cid IS NULL OR NOT public.is_celebration_host(_cid, auth.uid()) THEN
    RAISE EXCEPTION 'not allowed' USING ERRCODE = '42501';
  END IF;
  UPDATE public.guest_invite_tokens SET revoked_at = now() WHERE guest_id = _guest_id AND revoked_at IS NULL;
END; $$;

CREATE OR REPLACE FUNCTION public.guest_link_status(_celebration_id uuid)
RETURNS TABLE (guest_id uuid, active boolean, expires_at timestamptz)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.is_celebration_host(_celebration_id, auth.uid()) THEN
    RAISE EXCEPTION 'not allowed' USING ERRCODE = '42501';
  END IF;
  RETURN QUERY
  SELECT g.id, t.id IS NOT NULL, t.expires_at
  FROM public.celebration_guests g
  LEFT JOIN LATERAL (
    SELECT id, expires_at FROM public.guest_invite_tokens
    WHERE guest_id = g.id AND revoked_at IS NULL AND expires_at > now()
    ORDER BY created_at DESC LIMIT 1
  ) t ON true
  WHERE g.celebration_id = _celebration_id;
END; $$;

CREATE OR REPLACE FUNCTION public.add_cohost(_celebration_id uuid, _email text)
RETURNS text LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = public AS $$
DECLARE _uid uuid;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.celebrations WHERE id = _celebration_id AND owner_id = auth.uid()) THEN
    RAISE EXCEPTION 'not allowed' USING ERRCODE = '42501';
  END IF;
  SELECT id INTO _uid FROM auth.users WHERE lower(email) = lower(trim(_email)) AND coalesce(is_anonymous, false) = false;
  IF _uid IS NULL THEN RETURN 'not_found'; END IF;
  INSERT INTO public.celebration_members (celebration_id, user_id, role) VALUES (_celebration_id, _uid, 'cohost')
  ON CONFLICT DO NOTHING;
  RETURN 'added';
END; $$;

CREATE OR REPLACE FUNCTION public.list_cohosts(_celebration_id uuid)
RETURNS TABLE (user_id uuid, display_name text, role text)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.is_celebration_host(_celebration_id, auth.uid()) THEN
    RAISE EXCEPTION 'not allowed' USING ERRCODE = '42501';
  END IF;
  RETURN QUERY SELECT m.user_id, p.display_name, m.role FROM public.celebration_members m
  LEFT JOIN public.profiles p ON p.id = m.user_id WHERE m.celebration_id = _celebration_id ORDER BY m.role DESC;
END; $$;

-- Guest-facing RPCs (no account) ---------------------------------------------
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
    'guest', jsonb_build_object('name', g.name, 'plus_ones_allowed', g.plus_ones_allowed),
    'response', (SELECT jsonb_build_object('status', r.status, 'plus_ones', r.plus_ones, 'dietary_notes', r.dietary_notes,
                  'bringing', r.bringing, 'message', r.message, 'responded_at', r.responded_at)
                 FROM public.invitation_responses r WHERE r.guest_id = g.id)
  ) INTO _result
  FROM public.celebration_guests g JOIN public.celebrations c ON c.id = g.celebration_id
  WHERE g.id = _gid;
  RETURN _result;
END; $$;

CREATE OR REPLACE FUNCTION public.submit_rsvp(_token text, _status text, _plus_ones int, _dietary_notes text, _bringing text, _message text)
RETURNS text LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = public AS $$
DECLARE _hash text; _gid uuid; _allowed int; _calls int; _window timestamptz := date_trunc('hour', now());
BEGIN
  IF _token IS NULL OR char_length(_token) <> 64 THEN RETURN 'invalid'; END IF;
  _hash := public.hash_invite_token(_token);
  SELECT t.guest_id, g.plus_ones_allowed INTO _gid, _allowed
  FROM public.guest_invite_tokens t JOIN public.celebration_guests g ON g.id = t.guest_id
  WHERE t.token_hash = _hash AND t.revoked_at IS NULL AND t.expires_at > now();
  IF _gid IS NULL THEN RETURN 'invalid'; END IF;

  INSERT INTO public.rsvp_rate_limits (token_hash, window_start, calls) VALUES (_hash, _window, 1)
  ON CONFLICT (token_hash, window_start) DO UPDATE SET calls = public.rsvp_rate_limits.calls + 1
  RETURNING calls INTO _calls;
  IF _calls > 20 THEN RETURN 'rate_limited'; END IF;

  IF _status NOT IN ('yes','no','maybe') THEN RETURN 'invalid_status'; END IF;

  INSERT INTO public.invitation_responses AS r (guest_id, status, plus_ones, dietary_notes, bringing, message, responded_at)
  VALUES (_gid, _status,
          CASE WHEN _status = 'no' THEN 0 ELSE least(greatest(coalesce(_plus_ones, 0), 0), _allowed) END,
          nullif(left(trim(coalesce(_dietary_notes, '')), 300), ''),
          nullif(left(trim(coalesce(_bringing, '')), 200), ''),
          nullif(left(trim(coalesce(_message, '')), 500), ''),
          now())
  ON CONFLICT (guest_id) DO UPDATE SET status = excluded.status, plus_ones = excluded.plus_ones,
    dietary_notes = excluded.dietary_notes, bringing = excluded.bringing, message = excluded.message, responded_at = excluded.responded_at;
  RETURN 'ok';
END; $$;

REVOKE EXECUTE ON FUNCTION public.create_guest_link(uuid), public.revoke_guest_link(uuid), public.guest_link_status(uuid),
  public.add_cohost(uuid, text), public.list_cohosts(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.create_guest_link(uuid), public.revoke_guest_link(uuid), public.guest_link_status(uuid),
  public.add_cohost(uuid, text), public.list_cohosts(uuid) TO authenticated, service_role;
REVOKE EXECUTE ON FUNCTION public.get_invitation_by_token(text), public.submit_rsvp(text, text, int, text, text, text) FROM public;
GRANT EXECUTE ON FUNCTION public.get_invitation_by_token(text), public.submit_rsvp(text, text, int, text, text, text) TO anon, authenticated, service_role;
REVOKE EXECUTE ON FUNCTION public.hash_invite_token(text), public.gen_short_slug() FROM public, anon, authenticated;