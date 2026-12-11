CREATE OR REPLACE FUNCTION public.pg_screen(_code text)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  _game_id uuid;
  _display jsonb;
  _round jsonb;
BEGIN
  -- This endpoint is intentionally capability-authorized, not account-authorized:
  -- the 96-bit, unique, server-generated screen code grants this one display only.
  -- No game UUID, join code, player seat or caller-supplied audience is accepted.
  IF _code IS NULL OR char_length(_code) <> 24 OR _code !~ '^[0-9a-f]{24}$' THEN
    RETURN NULL;
  END IF;
  SELECT g.id INTO _game_id FROM public.pg_games AS g WHERE g.screen_code = _code;
  IF NOT FOUND OR _game_id IS NULL THEN
    RETURN NULL;
  END IF;

  _display := public.pg_snapshot(_game_id, 'screen', NULL);
  IF _display IS NULL THEN RETURN NULL; END IF;
  _round := _display->'round';
  -- Whitelist fields at every level, instead of forwarding protected rows or
  -- letting future changes to the private snapshot widen this public response.
  RETURN jsonb_build_object(
    'id', _display->'id', 'name', _display->'name', 'mode', _display->'mode',
    'status', _display->'status', 'version', _display->'version',
    'index', _display->'index', 'total', _display->'total',
    'join_code', CASE WHEN _display->>'status' = 'lobby' THEN _display->'join_code' ELSE NULL END,
    'screen_code', NULL, 'me', NULL,
    'players', coalesce((SELECT jsonb_agg(jsonb_build_object(
       'id', item->'id', 'name', item->'name', 'score', item->'score') ORDER BY ordinal)
       FROM jsonb_array_elements(_display->'players') WITH ORDINALITY AS p(item, ordinal)), '[]'::jsonb),
    'round', CASE WHEN jsonb_typeof(_round) = 'object' THEN jsonb_build_object(
      'id', _round->'id', 'prompt', _round->'prompt',
      'options', CASE WHEN _display->>'mode' = 'voting' THEN _round->'options' ELSE '[]'::jsonb END,
      'segment', _round->'segment', 'player_id', _round->'player_id',
      'resolved', _round->'resolved', 'awarded', _round->'awarded', 'voted', _round->'voted',
      'counts', CASE WHEN _display->>'mode' = 'voting' AND (_round->>'resolved')::boolean THEN _round->'counts' ELSE NULL END
    ) ELSE NULL END
  );
END;
$$;
REVOKE EXECUTE ON FUNCTION public.pg_screen(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.pg_screen(text) TO anon, authenticated;
COMMENT ON FUNCTION public.pg_screen(text) IS 'Party TV display-only capability endpoint: exact server-generated screen code required; explicit nested field whitelist, no protected game row/config/owner/seat/vote disclosure. Anonymous access is intentional for a shared TV.';