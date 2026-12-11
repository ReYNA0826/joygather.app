CREATE OR REPLACE FUNCTION public.bg_mark(_token text, _cell int) RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE p public.bg_players; g public.bg_games;
BEGIN
  p := public.bg_player_by_token(_token);
  IF p.id IS NULL THEN RETURN 'forbidden'; END IF;
  IF _cell IS NULL OR _cell NOT BETWEEN 0 AND 24 OR _cell = 12 THEN RETURN 'invalid'; END IF;
  SELECT * INTO g FROM public.bg_games WHERE id = p.game_id FOR UPDATE;
  SELECT * INTO p FROM public.bg_players WHERE id = p.id FOR UPDATE;
  IF g.id IS NULL OR g.status <> 'playing' THEN RETURN 'closed'; END IF;
  IF p.bingo_rank IS NOT NULL THEN RETURN 'already'; END IF;
  IF _cell = ANY(p.marks) THEN
    UPDATE public.bg_players SET marks = array_remove(marks, _cell) WHERE id = p.id;
  ELSE
    IF NOT (p.card[_cell + 1] = ANY(g.drawn)) THEN RETURN 'not_drawn'; END IF;
    UPDATE public.bg_players SET marks = marks || _cell WHERE id = p.id;
  END IF;
  RETURN 'ok';
END $$;
CREATE OR REPLACE FUNCTION public.bg_claim(_token text) RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE p public.bg_players; g public.bg_games; _valid int[];
BEGIN
  p := public.bg_player_by_token(_token);
  IF p.id IS NULL THEN RETURN 'forbidden'; END IF;
  SELECT * INTO g FROM public.bg_games WHERE id = p.game_id FOR UPDATE;
  SELECT * INTO p FROM public.bg_players WHERE id = p.id FOR UPDATE;
  IF g.id IS NULL OR g.status <> 'playing' THEN RETURN 'closed'; END IF;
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
CREATE OR REPLACE FUNCTION public.bg_host_step(_game uuid, _action text, _version int) RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE g public.bg_games; _pick int;
BEGIN
  IF _action IS NULL OR _version IS NULL THEN RETURN 'invalid'; END IF;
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
CREATE INDEX bg_games_owner_idx ON public.bg_games(owner_id);
CREATE INDEX bg_players_token_idx ON public.bg_players(token_hash);
REVOKE EXECUTE ON FUNCTION public.bg_has_line(int[]) FROM public;
GRANT EXECUTE ON FUNCTION public.bg_has_line(int[]) TO anon, authenticated;