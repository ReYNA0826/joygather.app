CREATE TABLE public.we_games (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL,
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 100),
  budget_min numeric CHECK (budget_min IS NULL OR budget_min >= 0),
  budget_max numeric CHECK (budget_max IS NULL OR budget_max >= 0),
  currency text NOT NULL DEFAULT 'USD' CHECK (currency ~ '^[A-Z]{3}$'),
  max_players int NOT NULL CHECK (max_players BETWEEN 2 AND 40),
  gift_count int NOT NULL CHECK (gift_count BETWEEN 2 AND 60),
  max_steals int NOT NULL DEFAULT 2 CHECK (max_steals BETWEEN 0 AND 10),
  turn_seconds int NOT NULL DEFAULT 60 CHECK (turn_seconds BETWEEN 15 AND 600),
  final_swap boolean NOT NULL DEFAULT true,
  order_mode text NOT NULL DEFAULT 'random' CHECK (order_mode IN ('random','manual')),
  join_code text NOT NULL UNIQUE,
  screen_code text NOT NULL UNIQUE DEFAULT encode(extensions.gen_random_bytes(12), 'hex'),
  status text NOT NULL DEFAULT 'lobby' CHECK (status IN ('lobby','playing','final_swap','paused','finished')),
  paused_from text,
  paused_remaining_ms int,
  version int NOT NULL DEFAULT 0,
  seat_turn int NOT NULL DEFAULT 0,
  current_player_id uuid,
  turn_deadline timestamptz,
  last_steal_gift uuid,
  last_steal_from uuid,
  last_steal_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  started_at timestamptz,
  ended_at timestamptz,
  CHECK (budget_min IS NULL OR budget_max IS NULL OR budget_min <= budget_max)
);
CREATE INDEX we_games_owner_idx ON public.we_games(owner_id);

CREATE TABLE public.we_players (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  game_id uuid NOT NULL REFERENCES public.we_games(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 40),
  seat int,
  token_hash text NOT NULL UNIQUE,
  last_seen_at timestamptz NOT NULL DEFAULT now(),
  joined_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX we_players_game_idx ON public.we_players(game_id);
CREATE UNIQUE INDEX we_players_name_idx ON public.we_players(game_id, lower(name));

CREATE TABLE public.we_gifts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  game_id uuid NOT NULL REFERENCES public.we_games(id) ON DELETE CASCADE,
  number int NOT NULL,
  status text NOT NULL DEFAULT 'closed' CHECK (status IN ('closed','open','locked')),
  owner_id uuid REFERENCES public.we_players(id) ON DELETE SET NULL,
  opened_by uuid REFERENCES public.we_players(id) ON DELETE SET NULL,
  steal_count int NOT NULL DEFAULT 0,
  description text CHECK (description IS NULL OR char_length(description) <= 120),
  photo_path text,
  UNIQUE (game_id, number)
);
CREATE INDEX we_gifts_owner_idx ON public.we_gifts(owner_id);
CREATE INDEX we_gifts_opened_idx ON public.we_gifts(opened_by);

CREATE TABLE public.we_events (
  id bigserial PRIMARY KEY,
  game_id uuid NOT NULL REFERENCES public.we_games(id) ON DELETE CASCADE,
  kind text NOT NULL,
  actor_id uuid REFERENCES public.we_players(id) ON DELETE SET NULL,
  gift_id uuid REFERENCES public.we_gifts(id) ON DELETE SET NULL,
  from_id uuid REFERENCES public.we_players(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX we_events_game_idx ON public.we_events(game_id, id);
CREATE INDEX we_events_actor_idx ON public.we_events(actor_id);
CREATE INDEX we_events_gift_idx ON public.we_events(gift_id);
CREATE INDEX we_events_from_idx ON public.we_events(from_id);

ALTER TABLE public.we_games ADD CONSTRAINT we_games_current_fk FOREIGN KEY (current_player_id) REFERENCES public.we_players(id) ON DELETE SET NULL;
CREATE INDEX we_games_current_idx ON public.we_games(current_player_id);

-- Grants: hosts may read/delete their own games; everything else goes through RPCs.
REVOKE ALL ON public.we_games, public.we_players, public.we_gifts, public.we_events FROM anon, authenticated;
GRANT SELECT, DELETE ON public.we_games TO authenticated;
GRANT ALL ON public.we_games, public.we_players, public.we_gifts, public.we_events TO service_role;
ALTER TABLE public.we_games ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.we_players ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.we_gifts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.we_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Host reads own games" ON public.we_games FOR SELECT TO authenticated USING (owner_id = auth.uid());
CREATE POLICY "Host deletes own games" ON public.we_games FOR DELETE TO authenticated USING (owner_id = auth.uid());

-- ---------- helpers ----------
CREATE OR REPLACE FUNCTION public.we_gen_code() RETURNS text LANGUAGE plpgsql VOLATILE SET search_path = public, extensions AS $$
DECLARE _a text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; _c text; _b bytea;
BEGIN
  LOOP
    _b := extensions.gen_random_bytes(6); _c := '';
    FOR i IN 0..5 LOOP _c := _c || substr(_a, (get_byte(_b, i) % 32) + 1, 1); END LOOP;
    EXIT WHEN NOT EXISTS (SELECT 1 FROM public.we_games WHERE join_code = _c);
  END LOOP;
  RETURN _c;
END $$;

CREATE OR REPLACE FUNCTION public.we_is_host(_game uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT auth.uid() IS NOT NULL AND coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) = false
    AND EXISTS (SELECT 1 FROM public.we_games WHERE id = _game AND owner_id = auth.uid())
$$;

CREATE OR REPLACE FUNCTION public.we_player_by_token(_token text) RETURNS public.we_players LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, extensions AS $$
  SELECT * FROM public.we_players WHERE _token IS NOT NULL AND char_length(_token) = 64 AND token_hash = public.hash_invite_token(_token)
$$;

-- Moves the turn to the next seat; ends the round with the final swap or finishes.
CREATE OR REPLACE FUNCTION public.we_advance(_game uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE g public.we_games; _next uuid; _first uuid;
BEGIN
  SELECT * INTO g FROM public.we_games WHERE id = _game;
  SELECT id INTO _next FROM public.we_players WHERE game_id = _game AND seat = g.seat_turn + 1;
  IF _next IS NOT NULL THEN
    UPDATE public.we_games SET seat_turn = seat_turn + 1, current_player_id = _next, turn_deadline = now() + make_interval(secs => turn_seconds),
      last_steal_gift = NULL, last_steal_from = NULL, last_steal_by = NULL WHERE id = _game;
    RETURN;
  END IF;
  SELECT id INTO _first FROM public.we_players WHERE game_id = _game AND seat = 1;
  IF g.final_swap AND _first IS NOT NULL AND EXISTS (SELECT 1 FROM public.we_gifts WHERE game_id = _game AND status = 'open' AND owner_id IS NOT NULL AND owner_id <> _first) THEN
    UPDATE public.we_games SET status = 'final_swap', current_player_id = _first, turn_deadline = now() + make_interval(secs => turn_seconds),
      last_steal_gift = NULL, last_steal_from = NULL, last_steal_by = NULL WHERE id = _game;
  ELSE
    UPDATE public.we_games SET status = 'finished', current_player_id = NULL, turn_deadline = NULL, ended_at = now() WHERE id = _game;
  END IF;
END $$;

CREATE OR REPLACE FUNCTION public.we_open_for(_game uuid, _player uuid, _gift uuid, _kind text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  UPDATE public.we_gifts SET owner_id = _player, opened_by = _player,
    status = CASE WHEN (SELECT max_steals FROM public.we_games WHERE id = _game) = 0 THEN 'locked' ELSE 'open' END
  WHERE id = _gift;
  INSERT INTO public.we_events (game_id, kind, actor_id, gift_id) VALUES (_game, _kind, _player, _gift);
  PERFORM public.we_advance(_game);
  UPDATE public.we_games SET version = version + 1 WHERE id = _game;
END $$;

-- Applies an expired turn timer (server-side, idempotent under the row lock).
CREATE OR REPLACE FUNCTION public.we_tick(_game uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE g public.we_games; _gift uuid;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.we_games WHERE id = _game AND status IN ('playing','final_swap') AND turn_deadline < now()) THEN RETURN; END IF;
  SELECT * INTO g FROM public.we_games WHERE id = _game FOR UPDATE;
  IF g.status NOT IN ('playing','final_swap') OR g.turn_deadline >= now() THEN RETURN; END IF;
  IF g.status = 'final_swap' THEN
    INSERT INTO public.we_events (game_id, kind, actor_id) VALUES (_game, 'final_timeout', g.current_player_id);
    UPDATE public.we_games SET status = 'finished', current_player_id = NULL, turn_deadline = NULL, ended_at = now(), version = version + 1 WHERE id = _game;
    RETURN;
  END IF;
  SELECT id INTO _gift FROM public.we_gifts WHERE game_id = _game AND status = 'closed' ORDER BY random() LIMIT 1;
  IF _gift IS NULL THEN
    PERFORM public.we_advance(_game);
    UPDATE public.we_games SET version = version + 1 WHERE id = _game;
  ELSE
    PERFORM public.we_open_for(_game, g.current_player_id, _gift, 'timeout_open');
  END IF;
END $$;

CREATE OR REPLACE FUNCTION public.we_snapshot(_game uuid, _audience text, _me uuid) RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT jsonb_build_object(
    'server_now', now(),
    'game', jsonb_build_object('id', g.id, 'name', g.name, 'status', g.status, 'version', g.version,
      'join_code', CASE WHEN _audience <> 'screen' OR g.status = 'lobby' THEN g.join_code END,
      'budget_min', g.budget_min, 'budget_max', g.budget_max, 'currency', g.currency,
      'max_players', g.max_players, 'gift_count', g.gift_count, 'max_steals', g.max_steals, 'turn_seconds', g.turn_seconds,
      'final_swap', g.final_swap, 'order_mode', g.order_mode, 'current_player_id', g.current_player_id,
      'turn_deadline', g.turn_deadline, 'paused_from', g.paused_from, 'paused_remaining_ms', g.paused_remaining_ms,
      'last_steal_gift', g.last_steal_gift, 'last_steal_from', g.last_steal_from, 'last_steal_by', g.last_steal_by,
      'screen_code', CASE WHEN _audience = 'host' THEN g.screen_code END),
    'me', _me,
    'players', coalesce((SELECT jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name, 'seat', p.seat,
        'connected', p.last_seen_at > now() - interval '15 seconds') ORDER BY p.seat NULLS LAST, p.joined_at)
      FROM public.we_players p WHERE p.game_id = g.id), '[]'::jsonb),
    'gifts', coalesce((SELECT jsonb_agg(jsonb_build_object('id', x.id, 'number', x.number, 'status', x.status, 'owner_id', x.owner_id,
        'opened_by', x.opened_by, 'steal_count', x.steal_count, 'description', x.description,
        'has_photo', CASE WHEN _audience = 'screen' THEN false ELSE x.photo_path IS NOT NULL END) ORDER BY x.number)
      FROM public.we_gifts x WHERE x.game_id = g.id), '[]'::jsonb),
    'events', CASE WHEN _audience = 'screen' THEN '[]'::jsonb ELSE coalesce((SELECT jsonb_agg(e ORDER BY (e->>'id')::bigint DESC) FROM (
        SELECT jsonb_build_object('id', ev.id, 'kind', ev.kind, 'actor_id', ev.actor_id, 'gift_id', ev.gift_id, 'from_id', ev.from_id, 'at', ev.created_at) e
        FROM public.we_events ev WHERE ev.game_id = g.id ORDER BY ev.id DESC LIMIT 60) s), '[]'::jsonb) END)
  FROM public.we_games g WHERE g.id = _game
$$;

-- ---------- host ----------
CREATE OR REPLACE FUNCTION public.we_create_game(_name text, _budget_min numeric, _budget_max numeric, _currency text, _max_players int,
  _gift_count int, _max_steals int, _turn_seconds int, _final_swap boolean, _order_mode text) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _id uuid;
BEGIN
  IF auth.uid() IS NULL OR coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) THEN RAISE EXCEPTION 'not_authenticated'; END IF;
  IF _gift_count < _max_players THEN RAISE EXCEPTION 'gifts_lt_players'; END IF;
  INSERT INTO public.we_games (owner_id, name, budget_min, budget_max, currency, max_players, gift_count, max_steals, turn_seconds, final_swap, order_mode, join_code)
  VALUES (auth.uid(), btrim(_name), _budget_min, _budget_max, coalesce(_currency, 'USD'), _max_players, _gift_count, coalesce(_max_steals, 2),
    coalesce(_turn_seconds, 60), coalesce(_final_swap, true), coalesce(_order_mode, 'random'), public.we_gen_code())
  RETURNING id INTO _id;
  INSERT INTO public.we_gifts (game_id, number) SELECT _id, n FROM generate_series(1, _gift_count) n;
  RETURN _id;
END $$;

CREATE OR REPLACE FUNCTION public.we_host_state(_game uuid) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.we_is_host(_game) THEN RETURN NULL; END IF;
  PERFORM public.we_tick(_game);
  RETURN public.we_snapshot(_game, 'host', NULL);
END $$;

CREATE OR REPLACE FUNCTION public.we_set_order(_game uuid, _players uuid[]) RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE g public.we_games; _n int;
BEGIN
  IF NOT public.we_is_host(_game) THEN RETURN 'forbidden'; END IF;
  SELECT * INTO g FROM public.we_games WHERE id = _game FOR UPDATE;
  IF g.status <> 'lobby' THEN RETURN 'started'; END IF;
  SELECT count(*) INTO _n FROM public.we_players WHERE game_id = _game;
  IF coalesce(array_length(_players, 1), 0) <> _n OR (SELECT count(DISTINCT x) FROM unnest(_players) x) <> _n
     OR EXISTS (SELECT 1 FROM unnest(_players) x WHERE NOT EXISTS (SELECT 1 FROM public.we_players p WHERE p.id = x AND p.game_id = _game)) THEN
    RETURN 'invalid';
  END IF;
  UPDATE public.we_players p SET seat = o.ord FROM unnest(_players) WITH ORDINALITY o(pid, ord) WHERE p.id = o.pid;
  UPDATE public.we_games SET order_mode = 'manual', version = version + 1 WHERE id = _game;
  RETURN 'ok';
END $$;

CREATE OR REPLACE FUNCTION public.we_start(_game uuid) RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE g public.we_games; _n int; _first uuid;
BEGIN
  IF NOT public.we_is_host(_game) THEN RETURN 'forbidden'; END IF;
  SELECT * INTO g FROM public.we_games WHERE id = _game FOR UPDATE;
  IF g.status <> 'lobby' THEN RETURN 'started'; END IF;
  SELECT count(*) INTO _n FROM public.we_players WHERE game_id = _game;
  IF _n < 2 THEN RETURN 'too_few'; END IF;
  IF _n > g.gift_count THEN RETURN 'too_many'; END IF;
  IF g.order_mode = 'random' OR EXISTS (SELECT 1 FROM public.we_players WHERE game_id = _game AND seat IS NULL) THEN
    UPDATE public.we_players p SET seat = r.rn FROM (SELECT id, row_number() OVER (ORDER BY random()) rn FROM public.we_players WHERE game_id = _game) r WHERE p.id = r.id;
  END IF;
  SELECT id INTO _first FROM public.we_players WHERE game_id = _game AND seat = 1;
  UPDATE public.we_games SET status = 'playing', seat_turn = 1, current_player_id = _first, started_at = now(),
    turn_deadline = now() + make_interval(secs => turn_seconds), version = version + 1 WHERE id = _game;
  INSERT INTO public.we_events (game_id, kind) VALUES (_game, 'start');
  RETURN 'ok';
END $$;

CREATE OR REPLACE FUNCTION public.we_pause(_game uuid) RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE g public.we_games;
BEGIN
  IF NOT public.we_is_host(_game) THEN RETURN 'forbidden'; END IF;
  PERFORM public.we_tick(_game);
  SELECT * INTO g FROM public.we_games WHERE id = _game FOR UPDATE;
  IF g.status NOT IN ('playing','final_swap') THEN RETURN 'not_running'; END IF;
  UPDATE public.we_games SET status = 'paused', paused_from = g.status,
    paused_remaining_ms = greatest(1000, (extract(epoch FROM (g.turn_deadline - now())) * 1000)::int), turn_deadline = NULL, version = version + 1 WHERE id = _game;
  INSERT INTO public.we_events (game_id, kind) VALUES (_game, 'pause');
  RETURN 'ok';
END $$;

CREATE OR REPLACE FUNCTION public.we_resume(_game uuid) RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE g public.we_games;
BEGIN
  IF NOT public.we_is_host(_game) THEN RETURN 'forbidden'; END IF;
  SELECT * INTO g FROM public.we_games WHERE id = _game FOR UPDATE;
  IF g.status <> 'paused' THEN RETURN 'not_paused'; END IF;
  UPDATE public.we_games SET status = g.paused_from, paused_from = NULL, turn_deadline = now() + make_interval(secs => g.paused_remaining_ms / 1000.0),
    paused_remaining_ms = NULL, version = version + 1 WHERE id = _game;
  INSERT INTO public.we_events (game_id, kind) VALUES (_game, 'resume');
  RETURN 'ok';
END $$;

-- Skip the current (e.g. disconnected) player: opens a random box for them; in the final swap they keep their gift.
CREATE OR REPLACE FUNCTION public.we_skip(_game uuid, _version int) RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE g public.we_games; _gift uuid;
BEGIN
  IF NOT public.we_is_host(_game) THEN RETURN 'forbidden'; END IF;
  SELECT * INTO g FROM public.we_games WHERE id = _game FOR UPDATE;
  IF g.version <> _version THEN RETURN 'stale'; END IF;
  IF g.status = 'final_swap' THEN
    INSERT INTO public.we_events (game_id, kind, actor_id) VALUES (_game, 'skip_final', g.current_player_id);
    UPDATE public.we_games SET status = 'finished', current_player_id = NULL, turn_deadline = NULL, ended_at = now(), version = version + 1 WHERE id = _game;
    RETURN 'ok';
  END IF;
  IF g.status <> 'playing' THEN RETURN 'not_running'; END IF;
  SELECT id INTO _gift FROM public.we_gifts WHERE game_id = _game AND status = 'closed' ORDER BY random() LIMIT 1;
  IF _gift IS NULL THEN RETURN 'no_closed'; END IF;
  PERFORM public.we_open_for(_game, g.current_player_id, _gift, 'skip_open');
  RETURN 'ok';
END $$;

CREATE OR REPLACE FUNCTION public.we_end(_game uuid) RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE g public.we_games;
BEGIN
  IF NOT public.we_is_host(_game) THEN RETURN 'forbidden'; END IF;
  SELECT * INTO g FROM public.we_games WHERE id = _game FOR UPDATE;
  IF g.status = 'finished' THEN RETURN 'finished'; END IF;
  UPDATE public.we_games SET status = 'finished', current_player_id = NULL, turn_deadline = NULL, paused_from = NULL, paused_remaining_ms = NULL,
    ended_at = now(), version = version + 1 WHERE id = _game;
  INSERT INTO public.we_events (game_id, kind) VALUES (_game, 'end');
  RETURN 'ok';
END $$;

CREATE OR REPLACE FUNCTION public.we_remove_player(_game uuid, _player uuid) RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE g public.we_games;
BEGIN
  IF NOT public.we_is_host(_game) THEN RETURN 'forbidden'; END IF;
  SELECT * INTO g FROM public.we_games WHERE id = _game FOR UPDATE;
  IF g.status <> 'lobby' THEN RETURN 'started'; END IF;
  DELETE FROM public.we_players WHERE id = _player AND game_id = _game;
  UPDATE public.we_players SET seat = NULL WHERE game_id = _game;
  UPDATE public.we_games SET order_mode = 'random', version = version + 1 WHERE id = _game;
  RETURN 'ok';
END $$;

-- New private seat link for a player who lost their device; the old key stops working.
CREATE OR REPLACE FUNCTION public.we_new_seat_link(_game uuid, _player uuid) RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$
DECLARE _token text := encode(extensions.gen_random_bytes(32), 'hex');
BEGIN
  IF NOT public.we_is_host(_game) THEN RETURN NULL; END IF;
  UPDATE public.we_players SET token_hash = public.hash_invite_token(_token) WHERE id = _player AND game_id = _game;
  IF NOT FOUND THEN RETURN NULL; END IF;
  RETURN _token;
END $$;

-- ---------- players (no account; private seat key) ----------
CREATE OR REPLACE FUNCTION public.we_lookup(_code text) RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT jsonb_build_object('id', id, 'name', name, 'status', status,
    'players', (SELECT count(*) FROM public.we_players p WHERE p.game_id = g.id), 'max_players', max_players)
  FROM public.we_games g WHERE join_code = upper(btrim(_code))
$$;

CREATE OR REPLACE FUNCTION public.we_join(_code text, _name text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$
DECLARE g public.we_games; _token text := encode(extensions.gen_random_bytes(32), 'hex'); _pid uuid; _n text := btrim(coalesce(_name, ''));
BEGIN
  IF char_length(_n) NOT BETWEEN 1 AND 40 THEN RETURN jsonb_build_object('error', 'name'); END IF;
  SELECT * INTO g FROM public.we_games WHERE join_code = upper(btrim(coalesce(_code, ''))) FOR UPDATE;
  IF g.id IS NULL THEN RETURN jsonb_build_object('error', 'not_found'); END IF;
  IF g.status <> 'lobby' THEN RETURN jsonb_build_object('error', 'started'); END IF;
  IF (SELECT count(*) FROM public.we_players WHERE game_id = g.id) >= g.max_players THEN RETURN jsonb_build_object('error', 'full'); END IF;
  IF EXISTS (SELECT 1 FROM public.we_players WHERE game_id = g.id AND lower(name) = lower(_n)) THEN RETURN jsonb_build_object('error', 'name_taken'); END IF;
  INSERT INTO public.we_players (game_id, name, token_hash) VALUES (g.id, _n, public.hash_invite_token(_token)) RETURNING id INTO _pid;
  UPDATE public.we_players SET seat = NULL WHERE game_id = g.id;
  UPDATE public.we_games SET version = version + 1 WHERE id = g.id;
  RETURN jsonb_build_object('game_id', g.id, 'player_id', _pid, 'token', _token);
END $$;

CREATE OR REPLACE FUNCTION public.we_state(_token text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE p public.we_players;
BEGIN
  p := public.we_player_by_token(_token);
  IF p.id IS NULL THEN RETURN NULL; END IF;
  PERFORM public.we_tick(p.game_id);
  IF p.last_seen_at < now() - interval '3 seconds' THEN UPDATE public.we_players SET last_seen_at = now() WHERE id = p.id; END IF;
  RETURN public.we_snapshot(p.game_id, 'player', p.id);
END $$;

CREATE OR REPLACE FUNCTION public.we_screen(_code text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _g uuid;
BEGIN
  SELECT id INTO _g FROM public.we_games WHERE screen_code = _code AND char_length(_code) = 24;
  IF _g IS NULL THEN RETURN NULL; END IF;
  PERFORM public.we_tick(_g);
  RETURN public.we_snapshot(_g, 'screen', NULL);
END $$;

-- Shared guard for player moves: returns the locked game or an error code.
CREATE OR REPLACE FUNCTION public.we_open(_token text, _gift uuid, _version int) RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE p public.we_players; g public.we_games; x public.we_gifts;
BEGIN
  p := public.we_player_by_token(_token);
  IF p.id IS NULL THEN RETURN 'invalid_seat'; END IF;
  PERFORM public.we_tick(p.game_id);
  SELECT * INTO g FROM public.we_games WHERE id = p.game_id FOR UPDATE;
  IF g.status = 'paused' THEN RETURN 'paused'; END IF;
  IF g.status <> 'playing' THEN RETURN 'not_running'; END IF;
  IF g.current_player_id IS DISTINCT FROM p.id THEN RETURN 'not_your_turn'; END IF;
  IF g.version <> _version THEN RETURN 'stale'; END IF;
  SELECT * INTO x FROM public.we_gifts WHERE id = _gift AND game_id = g.id;
  IF x.id IS NULL THEN RETURN 'no_gift'; END IF;
  IF x.status <> 'closed' THEN RETURN 'already_open'; END IF;
  PERFORM public.we_open_for(g.id, p.id, x.id, 'open');
  RETURN 'ok';
END $$;

CREATE OR REPLACE FUNCTION public.we_steal(_token text, _gift uuid, _version int) RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE p public.we_players; g public.we_games; x public.we_gifts;
BEGIN
  p := public.we_player_by_token(_token);
  IF p.id IS NULL THEN RETURN 'invalid_seat'; END IF;
  PERFORM public.we_tick(p.game_id);
  SELECT * INTO g FROM public.we_games WHERE id = p.game_id FOR UPDATE;
  IF g.status = 'paused' THEN RETURN 'paused'; END IF;
  IF g.status <> 'playing' THEN RETURN 'not_running'; END IF;
  IF g.current_player_id IS DISTINCT FROM p.id THEN RETURN 'not_your_turn'; END IF;
  IF g.version <> _version THEN RETURN 'stale'; END IF;
  SELECT * INTO x FROM public.we_gifts WHERE id = _gift AND game_id = g.id FOR UPDATE;
  IF x.id IS NULL THEN RETURN 'no_gift'; END IF;
  IF x.status = 'closed' THEN RETURN 'closed'; END IF;
  IF x.status = 'locked' THEN RETURN 'locked'; END IF;
  IF x.owner_id = p.id THEN RETURN 'own_gift'; END IF;
  IF g.last_steal_gift = x.id AND g.last_steal_from = p.id THEN RETURN 'no_steal_back'; END IF;
  UPDATE public.we_gifts SET owner_id = p.id, steal_count = steal_count + 1,
    status = CASE WHEN steal_count + 1 >= g.max_steals THEN 'locked' ELSE 'open' END WHERE id = x.id;
  INSERT INTO public.we_events (game_id, kind, actor_id, gift_id, from_id) VALUES (g.id, 'steal', p.id, x.id, x.owner_id);
  UPDATE public.we_games SET current_player_id = x.owner_id, turn_deadline = now() + make_interval(secs => turn_seconds),
    last_steal_gift = x.id, last_steal_from = x.owner_id, last_steal_by = p.id, version = version + 1 WHERE id = g.id;
  RETURN 'ok';
END $$;

-- Player 1's final swap (_gift NULL = keep current gift).
CREATE OR REPLACE FUNCTION public.we_final_swap(_token text, _gift uuid, _version int) RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE p public.we_players; g public.we_games; x public.we_gifts;
BEGIN
  p := public.we_player_by_token(_token);
  IF p.id IS NULL THEN RETURN 'invalid_seat'; END IF;
  PERFORM public.we_tick(p.game_id);
  SELECT * INTO g FROM public.we_games WHERE id = p.game_id FOR UPDATE;
  IF g.status = 'paused' THEN RETURN 'paused'; END IF;
  IF g.status <> 'final_swap' THEN RETURN 'not_final'; END IF;
  IF g.current_player_id IS DISTINCT FROM p.id THEN RETURN 'not_your_turn'; END IF;
  IF g.version <> _version THEN RETURN 'stale'; END IF;
  IF _gift IS NULL THEN
    INSERT INTO public.we_events (game_id, kind, actor_id) VALUES (g.id, 'final_keep', p.id);
  ELSE
    SELECT * INTO x FROM public.we_gifts WHERE id = _gift AND game_id = g.id FOR UPDATE;
    IF x.id IS NULL THEN RETURN 'no_gift'; END IF;
    IF x.status = 'closed' THEN RETURN 'closed'; END IF;
    IF x.status = 'locked' THEN RETURN 'locked'; END IF;
    IF x.owner_id = p.id THEN RETURN 'own_gift'; END IF;
    UPDATE public.we_gifts SET owner_id = x.owner_id WHERE game_id = g.id AND owner_id = p.id;
    UPDATE public.we_gifts SET owner_id = p.id WHERE id = x.id;
    INSERT INTO public.we_events (game_id, kind, actor_id, gift_id, from_id) VALUES (g.id, 'final_swap', p.id, x.id, x.owner_id);
  END IF;
  UPDATE public.we_games SET status = 'finished', current_player_id = NULL, turn_deadline = NULL, ended_at = now(), version = version + 1 WHERE id = g.id;
  RETURN 'ok';
END $$;

-- The player who opened a box says what it is.
CREATE OR REPLACE FUNCTION public.we_describe(_token text, _gift uuid, _text text) RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE p public.we_players; _t text := btrim(coalesce(_text, ''));
BEGIN
  p := public.we_player_by_token(_token);
  IF p.id IS NULL THEN RETURN 'invalid_seat'; END IF;
  IF char_length(_t) NOT BETWEEN 1 AND 120 THEN RETURN 'length'; END IF;
  UPDATE public.we_gifts SET description = _t WHERE id = _gift AND game_id = p.game_id AND opened_by = p.id;
  IF NOT FOUND THEN RETURN 'not_opener'; END IF;
  RETURN 'ok';
END $$;

-- Used only by the photo upload server function (service role).
CREATE OR REPLACE FUNCTION public.we_photo_target(_token text, _gift uuid) RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT x.game_id FROM public.we_gifts x JOIN public.we_players p ON p.id = x.opened_by
  WHERE x.id = _gift AND p.token_hash = public.hash_invite_token(_token)
$$;
CREATE OR REPLACE FUNCTION public.we_set_photo(_gift uuid, _path text) RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  UPDATE public.we_gifts SET photo_path = _path WHERE id = _gift
$$;

-- ---------- execute grants ----------
REVOKE EXECUTE ON FUNCTION public.we_gen_code(), public.we_advance(uuid), public.we_open_for(uuid, uuid, uuid, text), public.we_tick(uuid),
  public.we_snapshot(uuid, text, uuid), public.we_player_by_token(text), public.we_is_host(uuid),
  public.we_photo_target(text, uuid), public.we_set_photo(uuid, text) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.we_photo_target(text, uuid), public.we_set_photo(uuid, text) TO service_role;
REVOKE EXECUTE ON FUNCTION public.we_create_game(text, numeric, numeric, text, int, int, int, int, boolean, text), public.we_host_state(uuid),
  public.we_set_order(uuid, uuid[]), public.we_start(uuid), public.we_pause(uuid), public.we_resume(uuid), public.we_skip(uuid, int),
  public.we_end(uuid), public.we_remove_player(uuid, uuid), public.we_new_seat_link(uuid, uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.we_create_game(text, numeric, numeric, text, int, int, int, int, boolean, text), public.we_host_state(uuid),
  public.we_set_order(uuid, uuid[]), public.we_start(uuid), public.we_pause(uuid), public.we_resume(uuid), public.we_skip(uuid, int),
  public.we_end(uuid), public.we_remove_player(uuid, uuid), public.we_new_seat_link(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.we_lookup(text), public.we_join(text, text), public.we_state(text), public.we_screen(text),
  public.we_open(text, uuid, int), public.we_steal(text, uuid, int), public.we_final_swap(text, uuid, int), public.we_describe(text, uuid, text) TO anon, authenticated;