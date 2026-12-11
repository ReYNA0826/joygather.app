CREATE TABLE public.tq_games (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL,
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 100),
  seconds_per_question int NOT NULL DEFAULT 20 CHECK (seconds_per_question BETWEEN 5 AND 120),
  max_players int NOT NULL DEFAULT 40 CHECK (max_players BETWEEN 1 AND 100),
  join_code text NOT NULL UNIQUE,
  screen_code text NOT NULL UNIQUE DEFAULT encode(extensions.gen_random_bytes(12), 'hex'),
  status text NOT NULL DEFAULT 'lobby' CHECK (status IN ('lobby','question','reveal','finished')),
  current_index int NOT NULL DEFAULT 0,
  question_deadline timestamptz,
  question_started_at timestamptz,
  version int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  ended_at timestamptz
);
CREATE TABLE public.tq_questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  game_id uuid NOT NULL REFERENCES public.tq_games(id) ON DELETE CASCADE,
  position int NOT NULL,
  prompt text NOT NULL CHECK (char_length(prompt) BETWEEN 1 AND 300),
  options text[] NOT NULL CHECK (array_length(options,1) BETWEEN 2 AND 4),
  correct int NOT NULL,
  UNIQUE (game_id, position)
);
CREATE TABLE public.tq_players (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  game_id uuid NOT NULL REFERENCES public.tq_games(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 40),
  token_hash text NOT NULL,
  score int NOT NULL DEFAULT 0,
  joined_at timestamptz NOT NULL DEFAULT now(),
  last_seen_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX tq_players_name_idx ON public.tq_players(game_id, lower(name));
CREATE TABLE public.tq_answers (
  player_id uuid NOT NULL REFERENCES public.tq_players(id) ON DELETE CASCADE,
  game_id uuid NOT NULL REFERENCES public.tq_games(id) ON DELETE CASCADE,
  position int NOT NULL,
  choice int NOT NULL,
  points int NOT NULL DEFAULT 0,
  answered_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (player_id, position)
);
CREATE INDEX tq_answers_game_idx ON public.tq_answers(game_id, position);

REVOKE ALL ON public.tq_games, public.tq_questions, public.tq_players, public.tq_answers FROM anon, authenticated;
GRANT SELECT, DELETE ON public.tq_games TO authenticated;
GRANT ALL ON public.tq_games, public.tq_questions, public.tq_players, public.tq_answers TO service_role;
ALTER TABLE public.tq_games ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tq_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tq_players ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tq_answers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owner reads own trivia games" ON public.tq_games FOR SELECT TO authenticated USING (owner_id = (select auth.uid()));
CREATE POLICY "Owner deletes own trivia games" ON public.tq_games FOR DELETE TO authenticated USING (owner_id = (select auth.uid()));

CREATE OR REPLACE FUNCTION public.tq_player_by_token(_token text) RETURNS public.tq_players LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, extensions AS $$
  SELECT * FROM public.tq_players WHERE _token IS NOT NULL AND char_length(_token) = 64 AND token_hash = public.hash_invite_token(_token) LIMIT 1
$$;

-- Lazily closes a question whose time ran out or that everyone answered.
CREATE OR REPLACE FUNCTION public.tq_tick(_game uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE g public.tq_games; _p int; _a int;
BEGIN
  SELECT * INTO g FROM public.tq_games WHERE id = _game;
  IF g.status <> 'question' THEN RETURN; END IF;
  SELECT count(*) INTO _p FROM public.tq_players WHERE game_id = _game;
  SELECT count(*) INTO _a FROM public.tq_answers WHERE game_id = _game AND position = g.current_index;
  IF g.question_deadline <= now() OR (_p > 0 AND _a >= _p) THEN
    UPDATE public.tq_games SET status = 'reveal', version = version + 1 WHERE id = _game AND status = 'question' AND current_index = g.current_index;
  END IF;
END $$;

CREATE OR REPLACE FUNCTION public.tq_snapshot(_game uuid, _audience text, _player uuid) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE g public.tq_games; q public.tq_questions; _total int; _show boolean;
BEGIN
  SELECT * INTO g FROM public.tq_games WHERE id = _game;
  IF g.id IS NULL THEN RETURN NULL; END IF;
  SELECT count(*) INTO _total FROM public.tq_questions WHERE game_id = _game;
  SELECT * INTO q FROM public.tq_questions WHERE game_id = _game AND position = g.current_index;
  _show := g.status IN ('reveal','finished');
  RETURN jsonb_build_object(
    'id', g.id, 'name', g.name, 'status', g.status, 'version', g.version, 'index', g.current_index, 'total', _total,
    'seconds', g.seconds_per_question, 'deadline', g.question_deadline, 'server_now', now(),
    'join_code', CASE WHEN _audience <> 'screen' OR g.status = 'lobby' THEN g.join_code END,
    'screen_code', CASE WHEN _audience = 'host' THEN g.screen_code END,
    'question', CASE WHEN g.status IN ('question','reveal') AND q.id IS NOT NULL THEN jsonb_build_object('prompt', q.prompt, 'options', to_jsonb(q.options)) END,
    'correct', CASE WHEN _show AND g.status = 'reveal' THEN q.correct END,
    'counts', CASE WHEN g.status = 'reveal' THEN (SELECT coalesce(jsonb_agg(c ORDER BY i), '[]'::jsonb) FROM (
        SELECT i, (SELECT count(*) FROM public.tq_answers a WHERE a.game_id = g.id AND a.position = g.current_index AND a.choice = i) c
        FROM generate_series(0, coalesce(array_length(q.options,1),0) - 1) i) s) END,
    'answered', (SELECT count(*) FROM public.tq_answers WHERE game_id = g.id AND position = g.current_index),
    'players', coalesce((SELECT jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name, 'score', p.score) ORDER BY p.score DESC, p.joined_at)
      FROM public.tq_players p WHERE p.game_id = g.id), '[]'::jsonb),
    'me', CASE WHEN _player IS NOT NULL THEN (SELECT jsonb_build_object('id', p.id, 'name', p.name, 'score', p.score,
        'choice', (SELECT a.choice FROM public.tq_answers a WHERE a.player_id = p.id AND a.position = g.current_index),
        'points', CASE WHEN _show THEN (SELECT a.points FROM public.tq_answers a WHERE a.player_id = p.id AND a.position = g.current_index) END)
      FROM public.tq_players p WHERE p.id = _player) END
  );
END $$;

CREATE OR REPLACE FUNCTION public.tq_create_game(_name text, _seconds int, _questions jsonb) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$
DECLARE _id uuid; _c text; _q jsonb; _i int := 0; _opts text[];
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'forbidden' USING ERRCODE = '42501'; END IF;
  IF jsonb_typeof(_questions) <> 'array' OR jsonb_array_length(_questions) NOT BETWEEN 1 AND 50 THEN RAISE EXCEPTION 'invalid_questions'; END IF;
  LOOP
    _c := upper(substr(translate(encode(extensions.gen_random_bytes(8), 'base64'), '+/=0O1IL', ''), 1, 6));
    EXIT WHEN char_length(_c) = 6 AND NOT EXISTS (SELECT 1 FROM public.tq_games WHERE join_code = _c);
  END LOOP;
  INSERT INTO public.tq_games (owner_id, name, seconds_per_question, join_code) VALUES (auth.uid(), btrim(_name), _seconds, _c) RETURNING id INTO _id;
  FOR _q IN SELECT * FROM jsonb_array_elements(_questions) LOOP
    SELECT array_agg(btrim(x)) INTO _opts FROM jsonb_array_elements_text(_q->'options') x;
    IF (_q->>'correct')::int NOT BETWEEN 0 AND coalesce(array_length(_opts,1),0) - 1 OR EXISTS (SELECT 1 FROM unnest(_opts) o WHERE char_length(o) NOT BETWEEN 1 AND 120) THEN
      RAISE EXCEPTION 'invalid_questions';
    END IF;
    INSERT INTO public.tq_questions (game_id, position, prompt, options, correct) VALUES (_id, _i, btrim(_q->>'prompt'), _opts, (_q->>'correct')::int);
    _i := _i + 1;
  END LOOP;
  RETURN _id;
END $$;

CREATE OR REPLACE FUNCTION public.tq_host_state(_game uuid) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.tq_games WHERE id = _game AND owner_id = auth.uid()) THEN RETURN NULL; END IF;
  PERFORM public.tq_tick(_game);
  RETURN public.tq_snapshot(_game, 'host', NULL);
END $$;

-- Host moves: start / reveal / next. Version check prevents double taps.
CREATE OR REPLACE FUNCTION public.tq_host_step(_game uuid, _action text, _version int) RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE g public.tq_games; _total int;
BEGIN
  SELECT * INTO g FROM public.tq_games WHERE id = _game AND owner_id = auth.uid() FOR UPDATE;
  IF g.id IS NULL THEN RAISE EXCEPTION 'forbidden' USING ERRCODE = '42501'; END IF;
  IF g.version <> _version THEN RETURN 'stale'; END IF;
  SELECT count(*) INTO _total FROM public.tq_questions WHERE game_id = _game;
  IF _action = 'start' AND g.status = 'lobby' THEN
    IF NOT EXISTS (SELECT 1 FROM public.tq_players WHERE game_id = _game) THEN RETURN 'no_players'; END IF;
    UPDATE public.tq_games SET status = 'question', current_index = 0, question_started_at = now(), question_deadline = now() + make_interval(secs => seconds_per_question), version = version + 1 WHERE id = _game;
  ELSIF _action = 'reveal' AND g.status = 'question' THEN
    UPDATE public.tq_games SET status = 'reveal', version = version + 1 WHERE id = _game;
  ELSIF _action = 'next' AND g.status = 'reveal' THEN
    IF g.current_index + 1 >= _total THEN
      UPDATE public.tq_games SET status = 'finished', ended_at = now(), version = version + 1 WHERE id = _game;
    ELSE
      UPDATE public.tq_games SET status = 'question', current_index = current_index + 1, question_started_at = now(), question_deadline = now() + make_interval(secs => seconds_per_question), version = version + 1 WHERE id = _game;
    END IF;
  ELSIF _action = 'end' AND g.status <> 'finished' THEN
    UPDATE public.tq_games SET status = 'finished', ended_at = now(), version = version + 1 WHERE id = _game;
  ELSE RETURN 'invalid'; END IF;
  RETURN 'ok';
END $$;

CREATE OR REPLACE FUNCTION public.tq_lookup(_code text) RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT jsonb_build_object('id', g.id, 'name', g.name, 'status', g.status) FROM public.tq_games g WHERE join_code = upper(btrim(coalesce(_code,'')))
$$;

CREATE OR REPLACE FUNCTION public.tq_join(_code text, _name text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$
DECLARE g public.tq_games; _token text := encode(extensions.gen_random_bytes(32), 'hex'); _pid uuid; _n text := btrim(coalesce(_name, ''));
BEGIN
  IF char_length(_n) NOT BETWEEN 1 AND 40 THEN RETURN jsonb_build_object('error', 'name'); END IF;
  SELECT * INTO g FROM public.tq_games WHERE join_code = upper(btrim(coalesce(_code, ''))) FOR UPDATE;
  IF g.id IS NULL THEN RETURN jsonb_build_object('error', 'not_found'); END IF;
  IF g.status <> 'lobby' THEN RETURN jsonb_build_object('error', 'started'); END IF;
  IF (SELECT count(*) FROM public.tq_players WHERE game_id = g.id) >= g.max_players THEN RETURN jsonb_build_object('error', 'full'); END IF;
  IF EXISTS (SELECT 1 FROM public.tq_players WHERE game_id = g.id AND lower(name) = lower(_n)) THEN RETURN jsonb_build_object('error', 'name_taken'); END IF;
  INSERT INTO public.tq_players (game_id, name, token_hash) VALUES (g.id, _n, public.hash_invite_token(_token)) RETURNING id INTO _pid;
  UPDATE public.tq_games SET version = version + 1 WHERE id = g.id;
  RETURN jsonb_build_object('game_id', g.id, 'player_id', _pid, 'token', _token);
END $$;

CREATE OR REPLACE FUNCTION public.tq_state(_token text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE p public.tq_players;
BEGIN
  p := public.tq_player_by_token(_token);
  IF p.id IS NULL THEN RETURN NULL; END IF;
  PERFORM public.tq_tick(p.game_id);
  IF p.last_seen_at < now() - interval '3 seconds' THEN UPDATE public.tq_players SET last_seen_at = now() WHERE id = p.id; END IF;
  RETURN public.tq_snapshot(p.game_id, 'player', p.id);
END $$;

CREATE OR REPLACE FUNCTION public.tq_screen(_code text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _g uuid;
BEGIN
  SELECT id INTO _g FROM public.tq_games WHERE screen_code = _code AND char_length(_code) = 24;
  IF _g IS NULL THEN RETURN NULL; END IF;
  PERFORM public.tq_tick(_g);
  RETURN public.tq_snapshot(_g, 'screen', NULL);
END $$;

-- Answer once per question; points = 500 + up to 500 for speed when correct.
CREATE OR REPLACE FUNCTION public.tq_answer(_token text, _position int, _choice int) RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE p public.tq_players; g public.tq_games; q public.tq_questions; _pts int := 0; _frac numeric;
BEGIN
  p := public.tq_player_by_token(_token);
  IF p.id IS NULL THEN RETURN 'forbidden'; END IF;
  PERFORM public.tq_tick(p.game_id);
  SELECT * INTO g FROM public.tq_games WHERE id = p.game_id FOR UPDATE;
  IF g.status <> 'question' OR g.current_index <> _position OR g.question_deadline <= now() THEN RETURN 'closed'; END IF;
  SELECT * INTO q FROM public.tq_questions WHERE game_id = g.id AND position = _position;
  IF _choice NOT BETWEEN 0 AND array_length(q.options,1) - 1 THEN RETURN 'invalid'; END IF;
  IF EXISTS (SELECT 1 FROM public.tq_answers WHERE player_id = p.id AND position = _position) THEN RETURN 'already'; END IF;
  IF _choice = q.correct THEN
    _frac := greatest(0, least(1, extract(epoch FROM (g.question_deadline - now())) / g.seconds_per_question));
    _pts := 500 + round(500 * _frac);
  END IF;
  INSERT INTO public.tq_answers (player_id, game_id, position, choice, points) VALUES (p.id, g.id, _position, _choice, _pts);
  UPDATE public.tq_players SET score = score + _pts WHERE id = p.id;
  UPDATE public.tq_games SET version = version + 1 WHERE id = g.id;
  PERFORM public.tq_tick(g.id);
  RETURN 'ok';
END $$;

REVOKE EXECUTE ON FUNCTION public.tq_player_by_token(text), public.tq_tick(uuid), public.tq_snapshot(uuid, text, uuid) FROM public, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.tq_create_game(text, int, jsonb), public.tq_host_state(uuid), public.tq_host_step(uuid, text, int) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.tq_create_game(text, int, jsonb), public.tq_host_state(uuid), public.tq_host_step(uuid, text, int) TO authenticated;
GRANT EXECUTE ON FUNCTION public.tq_lookup(text), public.tq_join(text, text), public.tq_state(text), public.tq_screen(text), public.tq_answer(text, int, int) TO anon, authenticated;