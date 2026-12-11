-- Scale test: Secret Santa and White Elephant with 30 participants.
-- Runs inside one transaction and always ends with RAISE EXCEPTION carrying the report,
-- so every row it creates is rolled back automatically (nothing is left in the database).
DO $$
DECLARE
  host uuid := gen_random_uuid(); n int := 30; i int; j int; t0 timestamptz; rep text := '';
  gid uuid; code text; r text; js jsonb; toks jsonb := '{}'::jsonb; g public.we_games; gift uuid; act int := 0; steals int := 0; locked int;
  ssg uuid; sscode text; users uuid[] := ARRAY[]::uuid[]; ids uuid[]; bad int; ok boolean;
BEGIN
  PERFORM set_config('request.jwt.claims', json_build_object('sub', host, 'role', 'authenticated')::text, true);
  ---------------- White Elephant: 30 players, 35 gifts ----------------
  t0 := clock_timestamp();
  gid := public.we_create_game('Scale 30', 10, 25, 'USD', n, 35, 2, 60, true, 'random');
  SELECT join_code INTO code FROM public.we_games WHERE id = gid;
  FOR i IN 1..n LOOP
    js := public.we_join(code, 'Player ' || i);
    IF js ? 'error' THEN RAISE EXCEPTION 'join % failed %', i, js; END IF;
    toks := toks || jsonb_build_object(js->>'player_id', js->>'token');
  END LOOP;
  js := public.we_join(code, 'Extra'); rep := rep || format('WE 31st join -> %s; ', js->>'error');
  r := public.we_start(gid); IF r <> 'ok' THEN RAISE EXCEPTION 'start %', r; END IF;
  -- out-of-turn move must be refused
  SELECT * INTO g FROM public.we_games WHERE id = gid;
  SELECT id INTO gift FROM public.we_gifts WHERE game_id = gid AND status = 'closed' LIMIT 1;
  r := public.we_open((SELECT toks->>p.id::text FROM public.we_players p WHERE game_id = gid AND seat = 2), gift, g.version);
  rep := rep || format('out-of-turn -> %s; ', r);
  WHILE act < 2000 LOOP
    SELECT * INTO g FROM public.we_games WHERE id = gid;
    EXIT WHEN g.status NOT IN ('playing', 'final_swap');
    act := act + 1;
    IF g.status = 'final_swap' THEN
      SELECT id INTO gift FROM public.we_gifts WHERE game_id = gid AND status = 'open' AND owner_id <> g.current_player_id ORDER BY random() LIMIT 1;
      r := public.we_final_swap(toks->>g.current_player_id::text, gift, g.version);
      rep := rep || format('final swap -> %s; ', r); IF r <> 'ok' THEN RAISE EXCEPTION 'final %', r; END IF;
      CONTINUE;
    END IF;
    gift := NULL;
    IF random() < 0.55 THEN
      SELECT id INTO gift FROM public.we_gifts x WHERE game_id = gid AND status = 'open' AND owner_id <> g.current_player_id
        AND NOT coalesce(x.id = g.last_steal_gift AND g.last_steal_from = g.current_player_id AND x.owner_id = g.last_steal_by, false) ORDER BY random() LIMIT 1;
    END IF;
    IF gift IS NOT NULL THEN
      r := public.we_steal(toks->>g.current_player_id::text, gift, g.version); steals := steals + 1;
    ELSE
      SELECT id INTO gift FROM public.we_gifts WHERE game_id = gid AND status = 'closed' ORDER BY random() LIMIT 1;
      r := public.we_open(toks->>g.current_player_id::text, gift, g.version);
    END IF;
    IF r <> 'ok' THEN RAISE EXCEPTION 'move % failed: %', act, r; END IF;
    -- stale version replay must be refused
    IF act = 5 THEN rep := rep || format('stale replay -> %s; ', public.we_open(toks->>g.current_player_id::text, gift, g.version)); END IF;
  END LOOP;
  SELECT * INTO g FROM public.we_games WHERE id = gid;
  SELECT count(*) INTO locked FROM public.we_gifts WHERE game_id = gid AND status = 'locked';
  SELECT count(*) INTO bad FROM public.we_players p WHERE game_id = gid AND (SELECT count(*) FROM public.we_gifts WHERE owner_id = p.id) <> 1;
  IF locked > 0 THEN
    SELECT id INTO gift FROM public.we_gifts WHERE game_id = gid AND status = 'locked' LIMIT 1;
  END IF;
  rep := rep || format('WE status=%s moves=%s steals=%s locked=%s players_without_exactly_one_gift=%s max_steal_count=%s time=%sms | ',
    g.status, act, steals, locked, bad, (SELECT max(steal_count) FROM public.we_gifts WHERE game_id = gid), round(extract(epoch FROM clock_timestamp() - t0) * 1000));

  ---------------- Secret Santa: 30 participants, 15 couple exclusions ----------------
  t0 := clock_timestamp();
  INSERT INTO public.ss_groups (owner_id, name, budget_min, budget_max) VALUES (host, 'Scale 30', 10, 30) RETURNING id, join_code INTO ssg, sscode;
  FOR i IN 1..n LOOP
    users := users || gen_random_uuid();
    PERFORM set_config('request.jwt.claims', json_build_object('sub', users[i], 'role', 'authenticated')::text, true);
    r := public.ss_join(sscode, 'Person ' || i);
    IF r <> ssg::text THEN RAISE EXCEPTION 'ss join % -> %', i, r; END IF;
  END LOOP;
  PERFORM set_config('request.jwt.claims', json_build_object('sub', host, 'role', 'authenticated')::text, true);
  SELECT array_agg(id ORDER BY display_name) INTO ids FROM public.ss_participants WHERE group_id = ssg;
  FOR i IN 1..n BY 2 LOOP INSERT INTO public.ss_exclusions (group_id, a_id, b_id) VALUES (ssg, ids[i], ids[i + 1]); END LOOP;
  rep := rep || format('SS check=%s; ', public.ss_check_draw(ssg));
  -- matching speed: 50 repeated computations
  FOR i IN 1..50 LOOP IF public.ss_compute_matching(ssg) IS NULL THEN RAISE EXCEPTION 'matching failed'; END IF; END LOOP;
  rep := rep || format('50 matchings=%sms; ', round(extract(epoch FROM clock_timestamp() - t0) * 1000));
  r := public.ss_run_draw(ssg); rep := rep || format('draw=%s; ', r);
  SELECT count(*) INTO j FROM public.ss_assignments WHERE group_id = ssg;
  SELECT count(*) INTO bad FROM public.ss_assignments WHERE group_id = ssg AND giver_id = receiver_id;
  rep := rep || format('assignments=%s self=%s distinct_givers=%s distinct_receivers=%s excluded_pairs_drawn=%s; ', j, bad,
    (SELECT count(DISTINCT giver_id) FROM public.ss_assignments WHERE group_id = ssg),
    (SELECT count(DISTINCT receiver_id) FROM public.ss_assignments WHERE group_id = ssg),
    (SELECT count(*) FROM public.ss_assignments a JOIN public.ss_exclusions e ON e.group_id = ssg
       AND ((e.a_id = a.giver_id AND e.b_id = a.receiver_id) OR (e.b_id = a.giver_id AND e.a_id = a.receiver_id)) WHERE a.group_id = ssg));
  -- organizer read check under RLS
  SET LOCAL ROLE authenticated;
  rep := rep || format('organizer_visible_assignments=%s; ', (SELECT count(*) FROM public.ss_assignments WHERE group_id = ssg));
  PERFORM set_config('request.jwt.claims', json_build_object('sub', users[7], 'role', 'authenticated')::text, true);
  rep := rep || format('participant7_visible=%s; ', (SELECT count(*) FROM public.ss_assignments WHERE group_id = ssg));
  RESET ROLE;
  -- impossible: one person excluded from all 29 others, on a fresh group
  INSERT INTO public.ss_groups (owner_id, name) VALUES (host, 'Scale impossible') RETURNING id, join_code INTO ssg, sscode;
  FOR i IN 1..n LOOP
    PERFORM set_config('request.jwt.claims', json_build_object('sub', users[i], 'role', 'authenticated')::text, true);
    PERFORM public.ss_join(sscode, 'Person ' || i);
  END LOOP;
  PERFORM set_config('request.jwt.claims', json_build_object('sub', host, 'role', 'authenticated')::text, true);
  SELECT array_agg(id ORDER BY display_name) INTO ids FROM public.ss_participants WHERE group_id = ssg;
  FOR i IN 2..n LOOP INSERT INTO public.ss_exclusions (group_id, a_id, b_id) VALUES (ssg, ids[1], ids[i]); END LOOP;
  rep := rep || format('impossible check=%s draw=%s saved=%s', public.ss_check_draw(ssg), public.ss_run_draw(ssg),
    (SELECT count(*) FROM public.ss_assignments WHERE group_id = ssg));
  RAISE EXCEPTION 'REPORT(rolled back): %', rep;
END $$;
