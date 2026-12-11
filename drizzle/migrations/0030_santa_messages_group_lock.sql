CREATE OR REPLACE FUNCTION public.ss_msg_send(_group uuid, _body text, _client_key uuid) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE uid uuid := auth.uid(); g public.ss_groups; me uuid; rcv uuid; b text; m public.ss_messages; n int;
BEGIN
  IF uid IS NULL THEN RETURN jsonb_build_object('error','not_participant'); END IF;
  IF _client_key IS NULL THEN RETURN jsonb_build_object('error','invalid'); END IF;
  SELECT * INTO g FROM public.ss_groups WHERE id = _group FOR UPDATE;
  SELECT id INTO me FROM public.ss_participants WHERE group_id = _group AND user_id = uid FOR UPDATE;
  IF me IS NULL THEN RETURN jsonb_build_object('error','not_participant'); END IF;
  SELECT * INTO m FROM public.ss_messages WHERE giver_id = me AND client_key = _client_key;
  IF m.id IS NOT NULL THEN
    IF m.draw_stamp IS DISTINCT FROM g.drawn_at OR NOT public.ss_msg_current(m) THEN RETURN jsonb_build_object('error','stale'); END IF;
    RETURN jsonb_build_object('ok', true, 'id', m.id, 'status', CASE WHEN m.status='reported' THEN 'pending' ELSE m.status END, 'duplicate', true);
  END IF;
  IF g.status <> 'drawn' OR g.drawn_at IS NULL THEN RETURN jsonb_build_object('error','not_drawn'); END IF;
  SELECT receiver_id INTO rcv FROM public.ss_assignments WHERE group_id = _group AND giver_id = me;
  IF rcv IS NULL THEN RETURN jsonb_build_object('error','not_drawn'); END IF;
  b := btrim(coalesce(_body, ''));
  IF b = '' THEN RETURN jsonb_build_object('error','empty'); END IF;
  IF char_length(b) > 1000 THEN RETURN jsonb_build_object('error','too_long'); END IF;
  IF b ~ '<\s*[A-Za-z/!?]' OR b ~ '[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]' THEN RETURN jsonb_build_object('error','html'); END IF;
  SELECT count(*) INTO n FROM public.ss_messages WHERE giver_id = me AND draw_stamp = g.drawn_at AND status IN ('pending','reported');
  IF n >= 3 THEN RETURN jsonb_build_object('error','pending_limit'); END IF;
  SELECT count(*) INTO n FROM public.ss_messages WHERE giver_id = me AND created_at > now() - interval '24 hours';
  IF n >= 10 THEN RETURN jsonb_build_object('error','daily_limit'); END IF;
  INSERT INTO public.ss_messages(group_id, giver_id, receiver_id, draw_stamp, body, client_key)
    VALUES (_group, me, rcv, g.drawn_at, b, _client_key) RETURNING * INTO m;
  INSERT INTO public.ss_message_audit(message_id, actor_kind, actor_id, action, from_status, to_status)
    VALUES (m.id, 'sender', uid, 'send', 'new', 'pending');
  RETURN jsonb_build_object('ok', true, 'id', m.id, 'status', 'pending');
END $$;

CREATE OR REPLACE FUNCTION public.ss_msg_report(_message uuid) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE gid uuid; m public.ss_messages; BEGIN
  SELECT group_id INTO gid FROM public.ss_messages WHERE id = _message;
  IF gid IS NULL THEN RETURN 'not_found'; END IF;
  PERFORM 1 FROM public.ss_groups WHERE id = gid FOR UPDATE;
  SELECT * INTO m FROM public.ss_messages WHERE id = _message FOR UPDATE;
  IF m.id IS NULL OR m.group_id <> gid OR public.ss_participant_user(m.receiver_id) IS DISTINCT FROM auth.uid()
     OR m.status <> 'approved' OR NOT public.ss_msg_current(m) THEN RETURN 'not_found'; END IF;
  UPDATE public.ss_messages SET status = 'reported', reported_at = now(), version = version + 1 WHERE id = m.id;
  INSERT INTO public.ss_message_audit(message_id, actor_kind, actor_id, action, from_status, to_status)
    VALUES (m.id, 'receiver', auth.uid(), 'report', m.status, 'reported');
  RETURN 'ok';
END $$;

CREATE OR REPLACE FUNCTION public.ss_mod_act(_message uuid, _action text, _version int) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE uid uuid := auth.uid(); gid uuid; m public.ss_messages; ns text; BEGIN
  IF NOT public.ss_am_moderator() THEN RAISE EXCEPTION 'not allowed' USING ERRCODE = '42501'; END IF;
  ns := CASE _action WHEN 'approve' THEN 'approved' WHEN 'reject' THEN 'rejected' WHEN 'hide' THEN 'hidden' END;
  IF ns IS NULL THEN RETURN 'invalid'; END IF;
  SELECT group_id INTO gid FROM public.ss_messages WHERE id = _message;
  IF gid IS NULL THEN RETURN 'not_found'; END IF;
  PERFORM 1 FROM public.ss_groups WHERE id = gid FOR UPDATE;
  SELECT * INTO m FROM public.ss_messages WHERE id = _message FOR UPDATE;
  IF m.id IS NULL OR m.group_id <> gid THEN RETURN 'not_found'; END IF;
  IF m.version <> _version OR m.status NOT IN ('pending','reported') THEN RETURN 'conflict'; END IF;
  IF NOT public.ss_msg_current(m) THEN RETURN 'stale'; END IF;
  IF uid IN (public.ss_participant_user(m.giver_id), public.ss_participant_user(m.receiver_id)) THEN RETURN 'own'; END IF;
  UPDATE public.ss_messages SET status = ns, decided_at = now(), version = version + 1 WHERE id = m.id;
  INSERT INTO public.ss_message_audit(message_id, actor_kind, actor_id, action, from_status, to_status)
    VALUES (m.id, 'moderator', uid, _action, m.status, ns);
  RETURN 'ok';
END $$;

REVOKE ALL ON FUNCTION public.ss_msg_send(uuid, text, uuid), public.ss_msg_report(uuid), public.ss_mod_act(uuid, text, int) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.ss_msg_send(uuid, text, uuid), public.ss_msg_report(uuid), public.ss_mod_act(uuid, text, int) TO authenticated;