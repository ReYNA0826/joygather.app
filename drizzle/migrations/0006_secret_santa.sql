CREATE TABLE public.ss_groups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL,
  celebration_id uuid REFERENCES public.celebrations(id) ON DELETE SET NULL,
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 100),
  budget_min numeric CHECK (budget_min IS NULL OR budget_min >= 0),
  budget_max numeric CHECK (budget_max IS NULL OR budget_max >= 0),
  currency text NOT NULL DEFAULT 'USD' CHECK (currency ~ '^[A-Z]{3}$'),
  exchange_at timestamptz,
  signup_deadline timestamptz,
  timezone text NOT NULL DEFAULT 'America/New_York',
  join_code text NOT NULL UNIQUE DEFAULT encode(extensions.gen_random_bytes(9), 'hex'),
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','drawn')),
  drawn_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (budget_min IS NULL OR budget_max IS NULL OR budget_min <= budget_max)
);
CREATE INDEX ss_groups_owner_idx ON public.ss_groups(owner_id);
CREATE INDEX ss_groups_celebration_idx ON public.ss_groups(celebration_id);

CREATE TABLE public.ss_participants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id uuid NOT NULL REFERENCES public.ss_groups(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  display_name text NOT NULL CHECK (char_length(display_name) BETWEEN 1 AND 60),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (group_id, user_id)
);
CREATE INDEX ss_participants_user_idx ON public.ss_participants(user_id);

CREATE TABLE public.ss_exclusions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id uuid NOT NULL REFERENCES public.ss_groups(id) ON DELETE CASCADE,
  a_id uuid NOT NULL REFERENCES public.ss_participants(id) ON DELETE CASCADE,
  b_id uuid NOT NULL REFERENCES public.ss_participants(id) ON DELETE CASCADE,
  CHECK (a_id <> b_id)
);
CREATE INDEX ss_exclusions_group_idx ON public.ss_exclusions(group_id);
CREATE INDEX ss_exclusions_a_idx ON public.ss_exclusions(a_id);
CREATE INDEX ss_exclusions_b_idx ON public.ss_exclusions(b_id);
CREATE UNIQUE INDEX ss_exclusions_pair_idx ON public.ss_exclusions(group_id, least(a_id, b_id), greatest(a_id, b_id));

CREATE TABLE public.ss_assignments (
  group_id uuid NOT NULL REFERENCES public.ss_groups(id) ON DELETE CASCADE,
  giver_id uuid NOT NULL REFERENCES public.ss_participants(id) ON DELETE CASCADE,
  receiver_id uuid NOT NULL REFERENCES public.ss_participants(id) ON DELETE CASCADE,
  PRIMARY KEY (giver_id),
  UNIQUE (receiver_id),
  CHECK (giver_id <> receiver_id)
);
CREATE INDEX ss_assignments_group_idx ON public.ss_assignments(group_id);

CREATE TABLE public.ss_wishlist_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  participant_id uuid NOT NULL REFERENCES public.ss_participants(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 120),
  url text CHECK (url IS NULL OR (char_length(url) <= 500 AND url ~ '^https://')),
  note text CHECK (note IS NULL OR char_length(note) <= 300),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ss_wishlist_participant_idx ON public.ss_wishlist_items(participant_id);

-- Helpers (bypass RLS to avoid recursion)
CREATE OR REPLACE FUNCTION public.is_ss_organizer(_group uuid, _uid uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.ss_groups WHERE id = _group AND owner_id = _uid) $$;
CREATE OR REPLACE FUNCTION public.is_ss_member(_group uuid, _uid uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.ss_participants WHERE group_id = _group AND user_id = _uid) $$;
CREATE OR REPLACE FUNCTION public.is_ss_open(_group uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.ss_groups WHERE id = _group AND status = 'open') $$;
CREATE OR REPLACE FUNCTION public.ss_participant_user(_participant uuid) RETURNS uuid
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT user_id FROM public.ss_participants WHERE id = _participant $$;
CREATE OR REPLACE FUNCTION public.ss_gives_to(_receiver uuid, _uid uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.ss_assignments a JOIN public.ss_participants p ON p.id = a.giver_id
                 WHERE a.receiver_id = _receiver AND p.user_id = _uid) $$;
REVOKE EXECUTE ON FUNCTION public.is_ss_organizer(uuid, uuid), public.is_ss_member(uuid, uuid), public.is_ss_open(uuid),
  public.ss_participant_user(uuid), public.ss_gives_to(uuid, uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.is_ss_organizer(uuid, uuid), public.is_ss_member(uuid, uuid), public.is_ss_open(uuid),
  public.ss_participant_user(uuid), public.ss_gives_to(uuid, uuid) TO authenticated, service_role;

-- Grants
GRANT SELECT, INSERT, DELETE ON public.ss_groups TO authenticated;
GRANT UPDATE (name, celebration_id, budget_min, budget_max, currency, exchange_at, signup_deadline, timezone) ON public.ss_groups TO authenticated;
GRANT SELECT, DELETE ON public.ss_participants TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.ss_exclusions TO authenticated;
GRANT SELECT ON public.ss_assignments TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.ss_wishlist_items TO authenticated;
GRANT ALL ON public.ss_groups, public.ss_participants, public.ss_exclusions, public.ss_assignments, public.ss_wishlist_items TO service_role;

ALTER TABLE public.ss_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ss_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ss_exclusions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ss_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ss_wishlist_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Organizer or member reads group" ON public.ss_groups FOR SELECT TO authenticated
  USING (owner_id = auth.uid() OR public.is_ss_member(id, auth.uid()));
CREATE POLICY "Users create own group" ON public.ss_groups FOR INSERT TO authenticated
  WITH CHECK (owner_id = auth.uid() AND status = 'open' AND (celebration_id IS NULL OR public.is_celebration_host(celebration_id, auth.uid())));
CREATE POLICY "Organizer edits open group" ON public.ss_groups FOR UPDATE TO authenticated
  USING (owner_id = auth.uid() AND status = 'open')
  WITH CHECK (owner_id = auth.uid() AND (celebration_id IS NULL OR public.is_celebration_host(celebration_id, auth.uid())));
CREATE POLICY "Organizer deletes group" ON public.ss_groups FOR DELETE TO authenticated USING (owner_id = auth.uid());

CREATE POLICY "Organizer or members read participants" ON public.ss_participants FOR SELECT TO authenticated
  USING (public.is_ss_organizer(group_id, auth.uid()) OR public.is_ss_member(group_id, auth.uid()));
CREATE POLICY "Leave or remove before draw" ON public.ss_participants FOR DELETE TO authenticated
  USING (public.is_ss_open(group_id) AND (user_id = auth.uid() OR public.is_ss_organizer(group_id, auth.uid())));

CREATE POLICY "Organizer reads exclusions" ON public.ss_exclusions FOR SELECT TO authenticated
  USING (public.is_ss_organizer(group_id, auth.uid()));
CREATE POLICY "Organizer adds exclusions before draw" ON public.ss_exclusions FOR INSERT TO authenticated
  WITH CHECK (public.is_ss_organizer(group_id, auth.uid()) AND public.is_ss_open(group_id)
    AND EXISTS (SELECT 1 FROM public.ss_participants p WHERE p.id = a_id AND p.group_id = ss_exclusions.group_id)
    AND EXISTS (SELECT 1 FROM public.ss_participants p WHERE p.id = b_id AND p.group_id = ss_exclusions.group_id));
CREATE POLICY "Organizer removes exclusions before draw" ON public.ss_exclusions FOR DELETE TO authenticated
  USING (public.is_ss_organizer(group_id, auth.uid()) AND public.is_ss_open(group_id));

CREATE POLICY "Only the giver reads the assignment" ON public.ss_assignments FOR SELECT TO authenticated
  USING (public.ss_participant_user(giver_id) = auth.uid());

CREATE POLICY "Own wishlist or my recipient's" ON public.ss_wishlist_items FOR SELECT TO authenticated
  USING (public.ss_participant_user(participant_id) = auth.uid() OR public.ss_gives_to(participant_id, auth.uid()));
CREATE POLICY "Write own wishlist" ON public.ss_wishlist_items FOR INSERT TO authenticated
  WITH CHECK (public.ss_participant_user(participant_id) = auth.uid());
CREATE POLICY "Update own wishlist" ON public.ss_wishlist_items FOR UPDATE TO authenticated
  USING (public.ss_participant_user(participant_id) = auth.uid()) WITH CHECK (public.ss_participant_user(participant_id) = auth.uid());
CREATE POLICY "Delete own wishlist" ON public.ss_wishlist_items FOR DELETE TO authenticated
  USING (public.ss_participant_user(participant_id) = auth.uid());

CREATE TRIGGER ss_groups_updated BEFORE UPDATE ON public.ss_groups FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Join flow
CREATE OR REPLACE FUNCTION public.ss_group_by_code(_code text) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE g public.ss_groups;
BEGIN
  IF auth.uid() IS NULL THEN RETURN NULL; END IF;
  SELECT * INTO g FROM public.ss_groups WHERE join_code = _code;
  IF g.id IS NULL THEN RETURN NULL; END IF;
  RETURN jsonb_build_object('id', g.id, 'name', g.name, 'status', g.status, 'signup_deadline', g.signup_deadline,
    'exchange_at', g.exchange_at, 'timezone', g.timezone, 'budget_min', g.budget_min, 'budget_max', g.budget_max, 'currency', g.currency,
    'joined', public.is_ss_member(g.id, auth.uid()));
END; $$;

CREATE OR REPLACE FUNCTION public.ss_join(_code text, _display_name text) RETURNS text
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = public AS $$
DECLARE g public.ss_groups; _name text := left(trim(coalesce(_display_name, '')), 60);
BEGIN
  IF auth.uid() IS NULL OR coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) THEN RETURN 'auth'; END IF;
  IF _name = '' THEN RETURN 'name'; END IF;
  SELECT * INTO g FROM public.ss_groups WHERE join_code = _code FOR UPDATE;
  IF g.id IS NULL THEN RETURN 'invalid'; END IF;
  IF g.status <> 'open' THEN RETURN 'drawn'; END IF;
  IF g.signup_deadline IS NOT NULL AND g.signup_deadline < now() THEN RETURN 'closed'; END IF;
  IF (SELECT count(*) FROM public.ss_participants WHERE group_id = g.id) >= 100 THEN RETURN 'full'; END IF;
  INSERT INTO public.ss_participants (group_id, user_id, display_name) VALUES (g.id, auth.uid(), _name)
  ON CONFLICT (group_id, user_id) DO UPDATE SET display_name = excluded.display_name;
  RETURN g.id::text;
END; $$;

-- Matching: random-order augmenting paths (Kuhn). Returns [[giver, receiver], ...] or NULL when impossible.
CREATE OR REPLACE FUNCTION public.ss_compute_matching(_group uuid) RETURNS jsonb
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = public AS $$
DECLARE
  ids uuid[]; n int; allow boolean[]; match_r int[]; givers int[]; cand int[];
  u int; g int; v int; depth int; found boolean; visited boolean[]; sg int[]; si int[]; pr int[];
  i int; j int; res jsonb := '[]'::jsonb;
BEGIN
  SELECT array_agg(id ORDER BY random()) INTO ids FROM public.ss_participants WHERE group_id = _group;
  n := coalesce(array_length(ids, 1), 0);
  IF n < 3 THEN RETURN NULL; END IF;
  allow := array_fill(true, ARRAY[n * n]);
  FOR i IN 1..n LOOP allow[(i - 1) * n + i] := false; END LOOP;
  FOR i IN 1..n LOOP FOR j IN 1..n LOOP
    IF i <> j AND EXISTS (SELECT 1 FROM public.ss_exclusions e WHERE e.group_id = _group
         AND ((e.a_id = ids[i] AND e.b_id = ids[j]) OR (e.a_id = ids[j] AND e.b_id = ids[i]))) THEN
      allow[(i - 1) * n + j] := false;
    END IF;
  END LOOP; END LOOP;
  match_r := array_fill(NULL::int, ARRAY[n]);
  SELECT array_agg(x ORDER BY random()) INTO givers FROM generate_series(1, n) x;
  SELECT array_agg(x ORDER BY random()) INTO cand FROM generate_series(1, n) x;
  FOR i IN 1..n LOOP
    u := givers[i];
    visited := array_fill(false, ARRAY[n]);
    sg := ARRAY[u]; si := ARRAY[0]; pr := ARRAY[]::int[]; depth := 1; found := false;
    WHILE depth > 0 AND NOT found LOOP
      g := sg[depth]; si[depth] := si[depth] + 1;
      IF si[depth] > n THEN depth := depth - 1; CONTINUE; END IF;
      v := cand[si[depth]];
      IF NOT allow[(g - 1) * n + v] OR visited[v] THEN CONTINUE; END IF;
      visited[v] := true; pr[depth] := v;
      IF match_r[v] IS NULL THEN found := true;
      ELSE depth := depth + 1; sg[depth] := match_r[v]; si[depth] := 0; END IF;
    END LOOP;
    IF NOT found THEN RETURN NULL; END IF;
    FOR j IN 1..depth LOOP match_r[pr[j]] := sg[j]; END LOOP;
  END LOOP;
  FOR v IN 1..n LOOP res := res || jsonb_build_array(jsonb_build_array(ids[match_r[v]], ids[v])); END LOOP;
  RETURN res;
END; $$;
REVOKE EXECUTE ON FUNCTION public.ss_compute_matching(uuid) FROM public, anon, authenticated;

-- Organizer-only pre-check: 'ok' | 'too_few' | 'impossible' | 'drawn'
CREATE OR REPLACE FUNCTION public.ss_check_draw(_group uuid) RETURNS text
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = public AS $$
DECLARE g public.ss_groups;
BEGIN
  SELECT * INTO g FROM public.ss_groups WHERE id = _group;
  IF g.id IS NULL OR g.owner_id <> auth.uid() THEN RAISE EXCEPTION 'not allowed' USING ERRCODE = '42501'; END IF;
  IF g.status <> 'open' THEN RETURN 'drawn'; END IF;
  IF (SELECT count(*) FROM public.ss_participants WHERE group_id = _group) < 3 THEN RETURN 'too_few'; END IF;
  IF public.ss_compute_matching(_group) IS NULL THEN RETURN 'impossible'; END IF;
  RETURN 'ok';
END; $$;

-- The draw: one transaction, all-or-nothing.
CREATE OR REPLACE FUNCTION public.ss_run_draw(_group uuid) RETURNS text
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = public AS $$
DECLARE g public.ss_groups; m jsonb; pair jsonb; n int; inserted int;
BEGIN
  SELECT * INTO g FROM public.ss_groups WHERE id = _group FOR UPDATE;
  IF g.id IS NULL OR g.owner_id <> auth.uid() THEN RAISE EXCEPTION 'not allowed' USING ERRCODE = '42501'; END IF;
  IF g.status <> 'open' THEN RETURN 'drawn'; END IF;
  -- Freeze membership during the draw
  PERFORM 1 FROM public.ss_participants WHERE group_id = _group FOR UPDATE;
  SELECT count(*) INTO n FROM public.ss_participants WHERE group_id = _group;
  IF n < 3 THEN RETURN 'too_few'; END IF;
  m := public.ss_compute_matching(_group);
  IF m IS NULL THEN RETURN 'impossible'; END IF;
  FOR pair IN SELECT * FROM jsonb_array_elements(m) LOOP
    INSERT INTO public.ss_assignments (group_id, giver_id, receiver_id) VALUES (_group, (pair->>0)::uuid, (pair->>1)::uuid);
  END LOOP;
  SELECT count(*) INTO inserted FROM public.ss_assignments WHERE group_id = _group;
  IF inserted <> n OR EXISTS (
       SELECT 1 FROM public.ss_assignments a JOIN public.ss_exclusions e ON e.group_id = _group
       AND ((e.a_id = a.giver_id AND e.b_id = a.receiver_id) OR (e.b_id = a.giver_id AND e.a_id = a.receiver_id))
       WHERE a.group_id = _group) THEN
    RAISE EXCEPTION 'incomplete draw';
  END IF;
  UPDATE public.ss_groups SET status = 'drawn', drawn_at = now() WHERE id = _group;
  RETURN 'ok';
END; $$;

-- Participant: my own assignment (receiver name only)
CREATE OR REPLACE FUNCTION public.ss_draw_summary(_group uuid) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT CASE WHEN public.is_ss_organizer(_group, auth.uid()) OR public.is_ss_member(_group, auth.uid())
    THEN jsonb_build_object('participants', (SELECT count(*) FROM public.ss_participants WHERE group_id = _group),
                            'assigned', (SELECT count(*) FROM public.ss_assignments WHERE group_id = _group))
    ELSE NULL END $$;

REVOKE EXECUTE ON FUNCTION public.ss_group_by_code(text), public.ss_join(text, text), public.ss_check_draw(uuid),
  public.ss_run_draw(uuid), public.ss_draw_summary(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.ss_group_by_code(text), public.ss_join(text, text), public.ss_check_draw(uuid),
  public.ss_run_draw(uuid), public.ss_draw_summary(uuid) TO authenticated, service_role;