CREATE TABLE public.bg_games (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL,
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 100),
  deck_size int NOT NULL DEFAULT 40 CHECK (deck_size BETWEEN 24 AND 75),
  max_players int NOT NULL DEFAULT 60 CHECK (max_players BETWEEN 1 AND 100),
  join_code text NOT NULL UNIQUE,
  screen_code text NOT NULL UNIQUE DEFAULT encode(extensions.gen_random_bytes(12), 'hex'),
  status text NOT NULL DEFAULT 'lobby' CHECK (status IN ('lobby','playing','finished')),
  drawn int[] NOT NULL DEFAULT '{}',
  version int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  ended_at timestamptz
);
CREATE TABLE public.bg_players (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  game_id uuid NOT NULL REFERENCES public.bg_games(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 40),
  token_hash text NOT NULL,
  card int[] NOT NULL,
  marks int[] NOT NULL DEFAULT '{}',
  bingo_rank int,
  bingo_at timestamptz,
  false_claims int NOT NULL DEFAULT 0,
  joined_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX bg_players_name_idx ON public.bg_players(game_id, lower(name));

REVOKE ALL ON public.bg_games, public.bg_players FROM anon, authenticated;
GRANT SELECT, DELETE ON public.bg_games TO authenticated;
GRANT ALL ON public.bg_games, public.bg_players TO service_role;
ALTER TABLE public.bg_games ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bg_players ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owner reads own bingo games" ON public.bg_games FOR SELECT TO authenticated USING (owner_id = (select auth.uid()));
CREATE POLICY "Owner deletes own bingo games" ON public.bg_games FOR DELETE TO authenticated USING (owner_id = (select auth.uid()));

CREATE OR REPLACE FUNCTION public.bg_player_by_token(_token text) RETURNS public.bg_players LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, extensions AS $$
  SELECT * FROM public.bg_players WHERE _token IS NOT NULL AND char_length(_token) = 64 AND token_hash = public.hash_invite_token(_token) LIMIT 1
$$;

-- True when marks (plus free centre 12) complete a row, column or diagonal.
CREATE OR REPLACE FUNCTION public.bg_has_line(_marks int[]) RETURNS boolean LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM (
      SELECT ARRAY[r*5, r*5+1, r*5+2, r*5+3, r*5+4] l FROM generate_series(0,4) r
      UNION ALL SELECT ARRAY[c, c+5, c+10, c+15, c+20] FROM generate_series(0,4) c
      UNION ALL SELECT ARRAY[0,6,12,18,24] UNION ALL SELECT ARRAY[4,8,12,16,20]
    ) lines WHERE l <@ (coalesce(_marks, '{}') || 12)
  )
$$;

CREATE OR REPLACE FUNCTION public.bg_snapshot(_game uuid, _audience text, _player uuid) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE g public.bg_games;
BEGIN
  SELECT * INTO g FROM public.bg_games WHERE id = _game;
  IF g.id IS NULL THEN RETURN NULL; END IF;
  RETURN jsonb_build_object(
    'id', g.id, 'name', g.name, 'status', g.status, 'version', g.version, 'deck_size', g.deck_size,
    'drawn', to_jsonb(g.drawn),
    'join_code', CASE WHEN _audience <> 'screen' OR g.status = 'lobby' THEN g.join_code END,
    'screen_code', CASE WHEN _audience = 'host' THEN g.screen_code END,
    'players', coalesce((SELECT jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name, 'rank', p.bingo_rank) ORDER BY p.bingo_rank NULLS LAST, p.joined_at)
      FROM public.bg_players p WHERE p.game_id = g.id), '[]'::jsonb),
    'me', CASE WHEN _player IS NOT NULL THEN (SELECT jsonb_build_object('id', p.id, 'name', p.name, 'card', to_jsonb(p.card), 'marks', to_jsonb(p.marks), 'rank', p.bingo_rank)
      FROM public.bg_players p WHERE p.id = _player) END
  );
END $$;

CREATE OR REPLACE FUNCTION public.bg_create_game(_name text) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$
DECLARE _id uuid; _c text;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'forbidden' USING ERRCODE = '42501'; END IF;
  LOOP
    _c := upper(substr(translate(encode(extensions.gen_random_bytes(8), 'base64'), '+/=0O1IL', ''), 1, 6));
    EXIT WHEN char_length(_c) = 6 AND NOT EXISTS (SELECT 1 FROM public.bg_games WHERE join_code = _c);
  END LOOP;
  INSERT INTO public.bg_games (owner_id, name, join_code) VALUES (auth.uid(), btrim(coalesce(_name,'')), _c) RETURNING id INTO _id;
  RETURN _id;
END $$;

CREATE OR REPLACE FUNCTION public.bg_host_state(_game uuid) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.bg_games WHERE id = _game AND owner_id = auth.uid()) THEN RETURN NULL; END IF;
  RETURN public.bg_snapshot(_game, 'host', NULL);
END $$;

-- Host moves: start / draw / end. The server picks the drawn picture.
CREATE OR REPLACE FUNCTION public.bg_host_step(_game uuid, _action text, _version int) RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE g public.bg_games; _pick int;
BEGIN
  SELECT * INTO g FROM public.bg_games WHERE id = _game AND owner_id = auth.uid() FOR UPDATE;
  IF g.id IS NULL THEN RAISE EXCEPTION 'forbidden' USING ERRCODE = '42501'; END IF;
  IF g.version <> _version THEN RETURN 'stale'; END IF;
  IF _action = 'start' AND g.status = 'lobby' THEN
    IF NOT EXISTS (SELECT 1 FROM public.bg_players WHERE game_id = _game) THEN RETURN 'no_players'; END IF;
    UPDATE public.bg_games SET status = 'playing', version = version + 1 WHERE id = _game;
  ELSIF _action = 'draw' AND g.status = 'playing' THEN
    SELECT i INTO _pick FROM generate_series(0, g.deck_size - 1) i WHERE NOT (i = ANY(g.drawn)) ORDER BY random() LIMIT 1;
    IF _pick IS NULL THEN RETURN 'deck_empty'; END IF;
    UPDATE public.bg_games SET drawn = drawn || _pick, version = version + 1 WHERE id = _game;
  ELSIF _action = 'end' AND g.status <> 'finished' THEN
    UPDATE public.bg_games SET status = 'finished', ended_at = now(), version = version + 1 WHERE id = _game;
  ELSE RETURN 'invalid'; END IF;
  RETURN 'ok';
END $$;

CREATE OR REPLACE FUNCTION public.bg_lookup(_code text) RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT jsonb_build_object('id', g.id, 'name', g.name, 'status', g.status) FROM public.bg_games g WHERE join_code = upper(btrim(coalesce(_code,'')))
$$;

CREATE OR REPLACE FUNCTION public.bg_join(_code text, _name text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$
DECLARE g public.bg_games; _token text := encode(extensions.gen_random_bytes(32), 'hex'); _pid uuid; _n text := btrim(coalesce(_name, '')); _items int[]; _card int[];
BEGIN
  IF char_length(_n) NOT BETWEEN 1 AND 40 THEN RETURN jsonb_build_object('error', 'name'); END IF;
  SELECT * INTO g FROM public.bg_games WHERE join_code = upper(btrim(coalesce(_code, ''))) FOR UPDATE;
  IF g.id IS NULL THEN RETURN jsonb_build_object('error', 'not_found'); END IF;
  IF g.status <> 'lobby' THEN RETURN jsonb_build_object('error', 'started'); END IF;
  IF (SELECT count(*) FROM public.bg_players WHERE game_id = g.id) >= g.max_players THEN RETURN jsonb_build_object('error', 'full'); END IF;
  IF EXISTS (SELECT 1 FROM public.bg_players WHERE game_id = g.id AND lower(name) = lower(_n)) THEN RETURN jsonb_build_object('error', 'name_taken'); END IF;
  SELECT array_agg(i) INTO _items FROM (SELECT i FROM generate_series(0, g.deck_size - 1) i ORDER BY random() LIMIT 24) s;
  _card := _items[1:12] || ARRAY[-1] || _items[13:24];
  INSERT INTO public.bg_players (game_id, name, token_hash, card) VALUES (g.id, _n, public.hash_invite_token(_token), _card) RETURNING id INTO _pid;
  UPDATE public.bg_games SET version = version + 1 WHERE id = g.id;
  RETURN jsonb_build_object('game_id', g.id, 'player_id', _pid, 'token', _token);
END $$;

CREATE OR REPLACE FUNCTION public.bg_state(_token text) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE p public.bg_players;
BEGIN
  p := public.bg_player_by_token(_token);
  IF p.id IS NULL THEN RETURN NULL; END IF;
  RETURN public.bg_snapshot(p.game_id, 'player', p.id);
END $$;

CREATE OR REPLACE FUNCTION public.bg_screen(_code text) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE _g uuid;
BEGIN
  SELECT id INTO _g FROM public.bg_games WHERE screen_code = _code AND char_length(_code) = 24;
  IF _g IS NULL THEN RETURN NULL; END IF;
  RETURN public.bg_snapshot(_g, 'screen', NULL);
END $$;

-- Toggle a square; only pictures already called can be marked.
CREATE OR REPLACE FUNCTION public.bg_mark(_token text, _cell int) RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE p public.bg_players; g public.bg_games;
BEGIN
  p := public.bg_player_by_token(_token);
  IF p.id IS NULL THEN RETURN 'forbidden'; END IF;
  IF _cell IS NULL OR _cell NOT BETWEEN 0 AND 24 OR _cell = 12 THEN RETURN 'invalid'; END IF;
  SELECT * INTO g FROM public.bg_games WHERE id = p.game_id;
  IF g.status <> 'playing' THEN RETURN 'closed'; END IF;
  IF _cell = ANY(p.marks) THEN
    UPDATE public.bg_players SET marks = array_remove(marks, _cell) WHERE id = p.id;
  ELSE
    IF NOT (p.card[_cell + 1] = ANY(g.drawn)) THEN RETURN 'not_drawn'; END IF;
    UPDATE public.bg_players SET marks = marks || _cell WHERE id = p.id;
  END IF;
  RETURN 'ok';
END $$;

-- Claim bingo: the server verifies a full line of called pictures.
CREATE OR REPLACE FUNCTION public.bg_claim(_token text) RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE p public.bg_players; g public.bg_games; _valid int[];
BEGIN
  p := public.bg_player_by_token(_token);
  IF p.id IS NULL THEN RETURN 'forbidden'; END IF;
  SELECT * INTO g FROM public.bg_games WHERE id = p.game_id FOR UPDATE;
  IF g.status <> 'playing' THEN RETURN 'closed'; END IF;
  IF p.bingo_rank IS NOT NULL THEN RETURN 'already'; END IF;
  SELECT coalesce(array_agg(m), '{}') INTO _valid FROM unnest(p.marks) m WHERE p.card[m + 1] = ANY(g.drawn);
  IF NOT public.bg_has_line(_valid) THEN
    UPDATE public.bg_players SET false_claims = false_claims + 1 WHERE id = p.id;
    RETURN 'no_line';
  END IF;
  UPDATE public.bg_players SET bingo_rank = 1 + (SELECT count(*) FROM public.bg_players WHERE game_id = g.id AND bingo_rank IS NOT NULL), bingo_at = now() WHERE id = p.id;
  UPDATE public.bg_games SET version = version + 1 WHERE id = g.id;
  RETURN 'ok';
END $$;

REVOKE EXECUTE ON FUNCTION public.bg_player_by_token(text), public.bg_snapshot(uuid, text, uuid) FROM public, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.bg_create_game(text), public.bg_host_state(uuid), public.bg_host_step(uuid, text, int) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.bg_create_game(text), public.bg_host_state(uuid), public.bg_host_step(uuid, text, int) TO authenticated;
GRANT EXECUTE ON FUNCTION public.bg_lookup(text), public.bg_join(text, text), public.bg_state(text), public.bg_screen(text), public.bg_mark(text, int), public.bg_claim(text), public.bg_has_line(int[]) TO anon, authenticated;