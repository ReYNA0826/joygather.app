-- C1 regression: Secret Santa pairs cannot be reconstructed. Impersonates users via request.jwt.claims,
-- runs as role authenticated, and always ends with RAISE EXCEPTION so every row rolls back.
-- Run: psql -v ON_ERROR_STOP=0 -f scripts/security/santa_c1.sql  (expect "C1 REPORT ... fails=0")
DO $$
DECLARE org uuid := gen_random_uuid(); u uuid[] := ARRAY[gen_random_uuid(), gen_random_uuid(), gen_random_uuid()];
  stranger uuid := gen_random_uuid(); gid uuid; code text; p uuid[]; who uuid; giver int; rcv uuid; n int; i int;
  rep text := ''; fails int := 0; denied boolean;
BEGIN
  FOREACH who IN ARRAY u || org || stranger LOOP
    INSERT INTO auth.users (id, instance_id, aud, role, email, created_at, updated_at)
    VALUES (who, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', who || '@example.com', now(), now());
  END LOOP;
  PERFORM set_config('request.jwt.claims', json_build_object('sub', org, 'role', 'authenticated')::text, true);
  SET LOCAL ROLE authenticated;
  INSERT INTO public.ss_groups (owner_id, name) VALUES (org, 'C1') RETURNING id, join_code INTO gid, code;
  FOR i IN 1..3 LOOP
    PERFORM set_config('request.jwt.claims', json_build_object('sub', u[i], 'role', 'authenticated')::text, true);
    PERFORM public.ss_join(code, 'P' || i);
  END LOOP;
  SELECT array_agg(id ORDER BY display_name) INTO p FROM public.ss_participants WHERE group_id = gid;
  PERFORM set_config('request.jwt.claims', json_build_object('sub', u[1], 'role', 'authenticated')::text, true);
  INSERT INTO public.ss_wishlist_items (participant_id, title) VALUES (p[1], 'w1');
  PERFORM set_config('request.jwt.claims', json_build_object('sub', org, 'role', 'authenticated')::text, true);
  IF public.ss_run_draw(gid) <> 'ok' THEN RAISE EXCEPTION 'draw failed'; END IF;
  -- old helpers denied for member, organizer, stranger
  FOREACH who IN ARRAY ARRAY[u[2], org, stranger] LOOP
    PERFORM set_config('request.jwt.claims', json_build_object('sub', who, 'role', 'authenticated')::text, true);
    denied := false; BEGIN PERFORM public.ss_gives_to(p[1], u[2]); EXCEPTION WHEN insufficient_privilege THEN denied := true; END;
    IF NOT denied THEN fails := fails + 1; rep := rep || 'ss_gives_to open; '; END IF;
    denied := false; BEGIN PERFORM public.ss_participant_user(p[1]); EXCEPTION WHEN insufficient_privilege THEN denied := true; END;
    IF NOT denied THEN fails := fails + 1; rep := rep || 'ss_participant_user open; '; END IF;
  END LOOP;
  -- each giver sees exactly 1 own row; find giver of p[1]
  FOR i IN 1..3 LOOP
    PERFORM set_config('request.jwt.claims', json_build_object('sub', u[i], 'role', 'authenticated')::text, true);
    SELECT count(*) INTO n FROM public.ss_assignments WHERE group_id = gid;
    IF n <> 1 THEN fails := fails + 1; rep := rep || format('P%s sees %s rows; ', i, n); END IF;
    SELECT receiver_id INTO rcv FROM public.ss_assignments WHERE group_id = gid;
    IF rcv = p[1] THEN giver := i; END IF;
  END LOOP;
  FOR i IN 2..3 LOOP
    PERFORM set_config('request.jwt.claims', json_build_object('sub', u[i], 'role', 'authenticated')::text, true);
    SELECT count(*) INTO n FROM public.ss_wishlist_items WHERE participant_id = p[1];
    IF (i = giver AND n <> 1) OR (i <> giver AND n <> 0) THEN fails := fails + 1; rep := rep || format('wishlist P%s=%s; ', i, n); END IF;
    UPDATE public.ss_wishlist_items SET title = 'x' WHERE participant_id = p[1];
    DELETE FROM public.ss_wishlist_items WHERE participant_id = p[1];
    denied := false; BEGIN INSERT INTO public.ss_wishlist_items (participant_id, title) VALUES (p[1], 'forged');
      EXCEPTION WHEN insufficient_privilege THEN denied := true; END;
    IF NOT denied THEN fails := fails + 1; rep := rep || 'forged insert; '; END IF;
  END LOOP;
  PERFORM set_config('request.jwt.claims', json_build_object('sub', u[1], 'role', 'authenticated')::text, true);
  IF (SELECT title FROM public.ss_wishlist_items WHERE participant_id = p[1]) IS DISTINCT FROM 'w1' THEN fails := fails + 1; rep := rep || 'others altered wishlist; '; END IF;
  UPDATE public.ss_wishlist_items SET title = 'w2' WHERE participant_id = p[1];
  DELETE FROM public.ss_wishlist_items WHERE participant_id = p[1];
  GET DIAGNOSTICS n = ROW_COUNT; IF n <> 1 THEN fails := fails + 1; rep := rep || 'own delete failed; '; END IF;
  FOREACH who IN ARRAY ARRAY[org, stranger] LOOP
    PERFORM set_config('request.jwt.claims', json_build_object('sub', who, 'role', 'authenticated')::text, true);
    SELECT count(*) INTO n FROM public.ss_assignments WHERE group_id = gid;
    IF n <> 0 THEN fails := fails + 1; rep := rep || 'organizer/stranger sees assignments; '; END IF;
  END LOOP;
  RAISE EXCEPTION 'C1 REPORT giver_of_P1=P% fails=% %', giver, fails, rep;
END $$;
