-- Secret Santa without an account: a guest joins with only a name and keeps a private link.
-- The guest's participant row gets a random user_id that matches no account; the private
-- link token lives in its own table that no client role can read.

CREATE TABLE public.ss_guest_tokens (
  participant_id uuid PRIMARY KEY REFERENCES public.ss_participants(id) ON DELETE CASCADE,
  token text NOT NULL UNIQUE DEFAULT encode(extensions.gen_random_bytes(18), 'hex'),
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.ss_guest_tokens ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.ss_guest_tokens FROM public, anon, authenticated;
GRANT ALL ON public.ss_guest_tokens TO service_role;

-- Group facts by join code, also for visitors without a session.
CREATE OR REPLACE FUNCTION public.ss_group_by_code(_code text) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE g public.ss_groups;
BEGIN
  SELECT * INTO g FROM public.ss_groups WHERE join_code = _code;
  IF g.id IS NULL THEN RETURN NULL; END IF;
  RETURN jsonb_build_object('id', g.id, 'name', g.name, 'status', g.status, 'signup_deadline', g.signup_deadline,
    'exchange_at', g.exchange_at, 'timezone', g.timezone, 'budget_min', g.budget_min, 'budget_max', g.budget_max, 'currency', g.currency,
    'joined', auth.uid() IS NOT NULL AND public.is_ss_member(g.id, auth.uid()));
END; $$;

-- Join as a guest: returns {"token": "..."} or {"error": "name|invalid|drawn|closed|full|taken"}.
CREATE OR REPLACE FUNCTION public.ss_guest_join(_code text, _display_name text) RETURNS jsonb
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = public AS $$
DECLARE g public.ss_groups; _name text := left(btrim(coalesce(_display_name, '')), 60); pid uuid; tok text;
BEGIN
  IF _name = '' OR _name ~ '[\x00-\x1F\x7F]' THEN RETURN jsonb_build_object('error', 'name'); END IF;
  SELECT * INTO g FROM public.ss_groups WHERE join_code = _code FOR UPDATE;
  IF g.id IS NULL THEN RETURN jsonb_build_object('error', 'invalid'); END IF;
  IF g.status <> 'open' THEN RETURN jsonb_build_object('error', 'drawn'); END IF;
  IF g.signup_deadline IS NOT NULL AND g.signup_deadline < now() THEN RETURN jsonb_build_object('error', 'closed'); END IF;
  IF (SELECT count(*) FROM public.ss_participants WHERE group_id = g.id) >= 100 THEN RETURN jsonb_build_object('error', 'full'); END IF;
  IF EXISTS (SELECT 1 FROM public.ss_participants WHERE group_id = g.id AND lower(display_name) = lower(_name)) THEN
    RETURN jsonb_build_object('error', 'taken');
  END IF;
  INSERT INTO public.ss_participants (group_id, user_id, display_name) VALUES (g.id, gen_random_uuid(), _name) RETURNING id INTO pid;
  INSERT INTO public.ss_guest_tokens (participant_id) VALUES (pid) RETURNING token INTO tok;
  RETURN jsonb_build_object('token', tok);
END; $$;

CREATE OR REPLACE FUNCTION public.ss_guest_participant(_token text) RETURNS public.ss_participants
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT p.* FROM public.ss_guest_tokens t JOIN public.ss_participants p ON p.id = t.participant_id
  WHERE t.token = _token AND _token IS NOT NULL AND char_length(_token) = 36 $$;

CREATE OR REPLACE FUNCTION public.ss_wish_json(_participant uuid) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT coalesce(jsonb_agg(jsonb_build_object('id', w.id, 'title', w.title, 'url', w.url, 'note', w.note) ORDER BY w.created_at), '[]'::jsonb)
  FROM public.ss_wishlist_items w WHERE w.participant_id = _participant $$;

-- Everything a guest may see through their private link.
CREATE OR REPLACE FUNCTION public.ss_guest_view(_token text) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE p public.ss_participants; g public.ss_groups; r public.ss_participants;
BEGIN
  p := public.ss_guest_participant(_token);
  IF p.id IS NULL THEN RETURN NULL; END IF;
  SELECT * INTO g FROM public.ss_groups WHERE id = p.group_id;
  IF g.status = 'drawn' THEN
    SELECT rp.* INTO r FROM public.ss_assignments a JOIN public.ss_participants rp ON rp.id = a.receiver_id WHERE a.giver_id = p.id;
  END IF;
  RETURN jsonb_build_object(
    'group', jsonb_build_object('name', g.name, 'status', g.status, 'signup_deadline', g.signup_deadline, 'exchange_at', g.exchange_at,
      'timezone', g.timezone, 'budget_min', g.budget_min, 'budget_max', g.budget_max, 'currency', g.currency, 'join_code', g.join_code),
    'me', p.display_name,
    'names', (SELECT coalesce(jsonb_agg(x.display_name ORDER BY x.created_at), '[]'::jsonb) FROM public.ss_participants x WHERE x.group_id = g.id),
    'wishlist', public.ss_wish_json(p.id),
    'receiver', CASE WHEN r.id IS NULL THEN NULL ELSE jsonb_build_object('name', r.display_name, 'wishlist', public.ss_wish_json(r.id)) END);
END; $$;

-- Guest wishlist: 'ok' | 'invalid' | 'limit'
CREATE OR REPLACE FUNCTION public.ss_guest_wish_add(_token text, _title text, _url text, _note text) RETURNS text
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = public AS $$
DECLARE p public.ss_participants;
BEGIN
  p := public.ss_guest_participant(_token);
  IF p.id IS NULL THEN RETURN 'invalid'; END IF;
  IF (SELECT count(*) FROM public.ss_wishlist_items WHERE participant_id = p.id) >= 20 THEN RETURN 'limit'; END IF;
  INSERT INTO public.ss_wishlist_items (participant_id, title, url, note)
    VALUES (p.id, btrim(_title), nullif(btrim(coalesce(_url, '')), ''), nullif(btrim(coalesce(_note, '')), ''));
  RETURN 'ok';
EXCEPTION WHEN check_violation OR not_null_violation THEN RETURN 'invalid';
END; $$;

CREATE OR REPLACE FUNCTION public.ss_guest_wish_delete(_token text, _wish uuid) RETURNS text
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = public AS $$
DECLARE p public.ss_participants;
BEGIN
  p := public.ss_guest_participant(_token);
  IF p.id IS NULL THEN RETURN 'invalid'; END IF;
  DELETE FROM public.ss_wishlist_items WHERE id = _wish AND participant_id = p.id;
  RETURN 'ok';
END; $$;

-- Organizer: private links of the guests in their group, as {participant_id: token}.
CREATE OR REPLACE FUNCTION public.ss_guest_links(_group uuid) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT CASE WHEN public.is_ss_organizer(_group, auth.uid()) THEN
    (SELECT coalesce(jsonb_object_agg(p.id, t.token), '{}'::jsonb) FROM public.ss_participants p JOIN public.ss_guest_tokens t ON t.participant_id = p.id WHERE p.group_id = _group)
  ELSE NULL END $$;

-- Guests have no account, so no in-app notifications for them.
CREATE OR REPLACE FUNCTION public.ss_notify(_group uuid, _kind text) RETURNS void
LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  INSERT INTO public.notifications(user_id, kind, santa_group_id, data)
  SELECT p.user_id, _kind, _group, jsonb_build_object('title', g.name) FROM public.ss_participants p JOIN public.ss_groups g ON g.id = p.group_id
  WHERE p.group_id = _group AND p.user_id <> g.owner_id
    AND NOT EXISTS (SELECT 1 FROM public.ss_guest_tokens t WHERE t.participant_id = p.id) $$;

REVOKE EXECUTE ON FUNCTION public.ss_guest_participant(text), public.ss_wish_json(uuid) FROM public, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.ss_group_by_code(text), public.ss_guest_join(text, text), public.ss_guest_view(text),
  public.ss_guest_wish_add(text, text, text, text), public.ss_guest_wish_delete(text, uuid), public.ss_guest_links(uuid) FROM public;
REVOKE EXECUTE ON FUNCTION public.ss_guest_links(uuid) FROM anon;
GRANT EXECUTE ON FUNCTION public.ss_group_by_code(text), public.ss_guest_join(text, text), public.ss_guest_view(text),
  public.ss_guest_wish_add(text, text, text, text), public.ss_guest_wish_delete(text, uuid) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.ss_guest_links(uuid) TO authenticated, service_role;
