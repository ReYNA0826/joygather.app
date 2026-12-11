CREATE OR REPLACE FUNCTION public.tq_screen(_code text)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE _g uuid; s jsonb;
BEGIN
  -- Capability-authorized: the 96-bit server-generated screen code grants this one display only.
  IF _code IS NULL OR _code !~ '^[0-9a-f]{24}$' THEN RETURN NULL; END IF;
  SELECT id INTO _g FROM public.tq_games WHERE screen_code = _code;
  IF _g IS NULL THEN RETURN NULL; END IF;
  PERFORM public.tq_tick(_g);
  s := public.tq_snapshot(_g, 'screen', NULL);
  IF s IS NULL THEN RETURN NULL; END IF;
  RETURN jsonb_build_object(
    'id', s->'id', 'name', s->'name', 'status', s->'status', 'version', s->'version',
    'index', s->'index', 'total', s->'total', 'seconds', s->'seconds', 'deadline', s->'deadline',
    'server_now', s->'server_now',
    'join_code', CASE WHEN s->>'status' = 'lobby' THEN s->'join_code' END,
    'screen_code', NULL, 'me', NULL,
    'question', CASE WHEN jsonb_typeof(s->'question') = 'object'
      THEN jsonb_build_object('prompt', s->'question'->'prompt', 'options', s->'question'->'options') END,
    'correct', CASE WHEN s->>'status' = 'reveal' THEN s->'correct' END,
    'counts', CASE WHEN s->>'status' = 'reveal' THEN s->'counts' END,
    'answered', s->'answered',
    'players', coalesce((SELECT jsonb_agg(jsonb_build_object('id', i->'id', 'name', i->'name', 'score', i->'score') ORDER BY o)
      FROM jsonb_array_elements(s->'players') WITH ORDINALITY AS p(i, o)), '[]'::jsonb));
END $function$;

CREATE OR REPLACE FUNCTION public.we_screen(_code text)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE _g uuid; s jsonb; g jsonb;
BEGIN
  -- Capability-authorized: the 96-bit server-generated screen code grants this one display only.
  IF _code IS NULL OR _code !~ '^[0-9a-f]{24}$' THEN RETURN NULL; END IF;
  SELECT id INTO _g FROM public.we_games WHERE screen_code = _code;
  IF _g IS NULL THEN RETURN NULL; END IF;
  PERFORM public.we_tick(_g);
  s := public.we_snapshot(_g, 'screen', NULL);
  IF s IS NULL THEN RETURN NULL; END IF;
  g := s->'game';
  RETURN jsonb_build_object(
    'server_now', s->'server_now', 'me', NULL, 'events', '[]'::jsonb,
    'game', jsonb_build_object('id', g->'id', 'name', g->'name', 'status', g->'status', 'version', g->'version',
      'join_code', CASE WHEN g->>'status' = 'lobby' THEN g->'join_code' END,
      'budget_min', g->'budget_min', 'budget_max', g->'budget_max', 'currency', g->'currency',
      'max_players', g->'max_players', 'gift_count', g->'gift_count', 'max_steals', g->'max_steals',
      'turn_seconds', g->'turn_seconds', 'final_swap', g->'final_swap', 'order_mode', g->'order_mode',
      'current_player_id', g->'current_player_id', 'turn_deadline', g->'turn_deadline',
      'paused_from', g->'paused_from', 'paused_remaining_ms', g->'paused_remaining_ms',
      'last_steal_gift', g->'last_steal_gift', 'last_steal_from', g->'last_steal_from', 'last_steal_by', g->'last_steal_by',
      'mode', g->'mode', 'last_twist', g->'last_twist', 'screen_code', NULL),
    'players', coalesce((SELECT jsonb_agg(jsonb_build_object('id', i->'id', 'name', i->'name', 'seat', i->'seat',
        'connected', i->'connected') ORDER BY o) FROM jsonb_array_elements(s->'players') WITH ORDINALITY AS p(i, o)), '[]'::jsonb),
    'gifts', coalesce((SELECT jsonb_agg(jsonb_build_object('id', i->'id', 'number', i->'number', 'status', i->'status',
        'owner_id', i->'owner_id', 'opened_by', i->'opened_by', 'steal_count', i->'steal_count',
        'description', i->'description', 'has_photo', false) ORDER BY o)
      FROM jsonb_array_elements(s->'gifts') WITH ORDINALITY AS p(i, o)), '[]'::jsonb));
END $function$;

REVOKE ALL ON FUNCTION public.tq_screen(text), public.we_screen(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.tq_screen(text), public.we_screen(text) TO anon, authenticated;