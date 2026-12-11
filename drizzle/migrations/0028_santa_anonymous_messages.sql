CREATE TABLE public.ss_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id uuid NOT NULL REFERENCES public.ss_groups(id) ON DELETE CASCADE,
  giver_id uuid NOT NULL REFERENCES public.ss_participants(id) ON DELETE CASCADE,
  receiver_id uuid NOT NULL REFERENCES public.ss_participants(id) ON DELETE CASCADE,
  draw_stamp timestamptz NOT NULL,
  body text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 1000),
  client_key uuid NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected','hidden','reported')),
  version int NOT NULL DEFAULT 1,
  created_at timestamptz NOT NULL DEFAULT now(),
  decided_at timestamptz,
  reported_at timestamptz,
  UNIQUE (giver_id, client_key)
);
CREATE INDEX ss_messages_receiver_idx ON public.ss_messages(receiver_id, status);
CREATE INDEX ss_messages_group_idx ON public.ss_messages(group_id);
CREATE INDEX ss_messages_queue_idx ON public.ss_messages(status, created_at) WHERE status IN ('pending','reported');

CREATE TABLE public.ss_message_audit (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  message_id uuid NOT NULL REFERENCES public.ss_messages(id) ON DELETE CASCADE,
  actor_kind text NOT NULL CHECK (actor_kind IN ('moderator','receiver','sender')),
  actor_id uuid NOT NULL,
  action text NOT NULL CHECK (action IN ('send','approve','reject','hide','report')),
  from_status text NOT NULL,
  to_status text NOT NULL,
  at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ss_message_audit_msg_idx ON public.ss_message_audit(message_id);

ALTER TABLE public.ss_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ss_message_audit ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.ss_messages, public.ss_message_audit FROM public, anon, authenticated;

CREATE FUNCTION public.ss_msg_current(_m public.ss_messages) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.ss_groups g JOIN public.ss_assignments a ON a.group_id = g.id
    WHERE g.id = _m.group_id AND g.status = 'drawn' AND g.drawn_at = _m.draw_stamp
      AND a.giver_id = _m.giver_id AND a.receiver_id = _m.receiver_id) $$;
REVOKE ALL ON FUNCTION public.ss_msg_current(public.ss_messages) FROM public, anon, authenticated;

CREATE FUNCTION public.ss_am_moderator() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT auth.uid() IS NOT NULL AND EXISTS (SELECT 1 FROM public.user_roles r
    WHERE r.user_id = auth.uid() AND r.role IN ('admin','moderator')) $$;
REVOKE ALL ON FUNCTION public.ss_am_moderator() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.ss_am_moderator() TO authenticated;

CREATE FUNCTION public.ss_msg_send(_group uuid, _body text, _client_key uuid) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE uid uuid := auth.uid(); g public.ss_groups; me uuid; rcv uuid; b text; m public.ss_messages; n int;
BEGIN
  IF uid IS NULL THEN RETURN jsonb_build_object('error','not_participant'); END IF;
  IF _client_key IS NULL THEN RETURN jsonb_build_object('error','invalid'); END IF;
  SELECT * INTO g FROM public.ss_groups WHERE id = _group;
  SELECT id INTO me FROM public.ss_participants WHERE group_id = _group AND user_id = uid FOR UPDATE;
  IF me IS NULL THEN RETURN jsonb_build_object('error','not_participant'); END IF;
  SELECT * INTO m FROM public.ss_messages WHERE giver_id = me AND client_key = _client_key;
  IF m.id IS NOT NULL THEN RETURN jsonb_build_object('ok', true, 'id', m.id, 'status', CASE WHEN m.status='reported' THEN 'pending' ELSE m.status END, 'duplicate', true); END IF;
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

CREATE FUNCTION public.ss_msg_sent(_group uuid) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT coalesce(jsonb_agg(jsonb_build_object('id', m.id, 'body', m.body,
      'status', CASE WHEN m.status = 'reported' THEN 'pending' ELSE m.status END,
      'created_at', m.created_at) ORDER BY m.created_at DESC), '[]'::jsonb)
  FROM public.ss_messages m JOIN public.ss_participants p ON p.id = m.giver_id
  JOIN public.ss_groups g ON g.id = m.group_id
  WHERE m.group_id = _group AND p.user_id = auth.uid() AND g.drawn_at = m.draw_stamp AND public.ss_msg_current(m) $$;

CREATE FUNCTION public.ss_msg_inbox(_group uuid) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT coalesce(jsonb_agg(jsonb_build_object('id', m.id, 'body', m.body, 'approved_at', m.decided_at)
      ORDER BY m.decided_at DESC), '[]'::jsonb)
  FROM public.ss_messages m JOIN public.ss_participants p ON p.id = m.receiver_id
  WHERE m.group_id = _group AND p.user_id = auth.uid() AND m.status = 'approved' AND public.ss_msg_current(m) $$;

CREATE FUNCTION public.ss_msg_report(_message uuid) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE m public.ss_messages; BEGIN
  SELECT * INTO m FROM public.ss_messages WHERE id = _message FOR UPDATE;
  IF m.id IS NULL OR public.ss_participant_user(m.receiver_id) IS DISTINCT FROM auth.uid()
     OR m.status <> 'approved' OR NOT public.ss_msg_current(m) THEN RETURN 'not_found'; END IF;
  UPDATE public.ss_messages SET status = 'reported', reported_at = now(), version = version + 1 WHERE id = m.id;
  INSERT INTO public.ss_message_audit(message_id, actor_kind, actor_id, action, from_status, to_status)
    VALUES (m.id, 'receiver', auth.uid(), 'report', m.status, 'reported');
  RETURN 'ok';
END $$;

CREATE FUNCTION public.ss_mod_queue(_group uuid DEFAULT NULL, _limit int DEFAULT 25, _before timestamptz DEFAULT NULL) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE uid uuid := auth.uid(); lim int := least(greatest(coalesce(_limit, 25), 1), 50);
BEGIN
  IF NOT public.ss_am_moderator() THEN RAISE EXCEPTION 'not allowed' USING ERRCODE = '42501'; END IF;
  RETURN (SELECT coalesce(jsonb_agg(jsonb_build_object('id', q.id, 'group_id', q.group_id, 'body', q.body, 'status', q.status,
      'version', q.version, 'created_at', q.created_at, 'reported_at', q.reported_at) ORDER BY q.created_at), '[]'::jsonb)
    FROM (SELECT m.* FROM public.ss_messages m
      WHERE m.status IN ('pending','reported') AND (_group IS NULL OR m.group_id = _group)
        AND (_before IS NULL OR m.created_at > _before)
        AND public.ss_participant_user(m.giver_id) IS DISTINCT FROM uid AND public.ss_participant_user(m.receiver_id) IS DISTINCT FROM uid
        AND public.ss_msg_current(m)
      ORDER BY m.created_at LIMIT lim) q);
END $$;

CREATE FUNCTION public.ss_mod_act(_message uuid, _action text, _version int) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE uid uuid := auth.uid(); m public.ss_messages; ns text; BEGIN
  IF NOT public.ss_am_moderator() THEN RAISE EXCEPTION 'not allowed' USING ERRCODE = '42501'; END IF;
  ns := CASE _action WHEN 'approve' THEN 'approved' WHEN 'reject' THEN 'rejected' WHEN 'hide' THEN 'hidden' END;
  IF ns IS NULL THEN RETURN 'invalid'; END IF;
  SELECT * INTO m FROM public.ss_messages WHERE id = _message FOR UPDATE;
  IF m.id IS NULL THEN RETURN 'not_found'; END IF;
  IF m.version <> _version OR m.status NOT IN ('pending','reported') THEN RETURN 'conflict'; END IF;
  IF NOT public.ss_msg_current(m) THEN RETURN 'stale'; END IF;
  IF uid IN (public.ss_participant_user(m.giver_id), public.ss_participant_user(m.receiver_id)) THEN RETURN 'own'; END IF;
  UPDATE public.ss_messages SET status = ns, decided_at = now(), version = version + 1 WHERE id = m.id;
  INSERT INTO public.ss_message_audit(message_id, actor_kind, actor_id, action, from_status, to_status)
    VALUES (m.id, 'moderator', uid, _action, m.status, ns);
  RETURN 'ok';
END $$;

REVOKE ALL ON FUNCTION public.ss_msg_send(uuid, text, uuid), public.ss_msg_sent(uuid), public.ss_msg_inbox(uuid),
  public.ss_msg_report(uuid), public.ss_mod_queue(uuid, int, timestamptz), public.ss_mod_act(uuid, text, int) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.ss_msg_send(uuid, text, uuid), public.ss_msg_sent(uuid), public.ss_msg_inbox(uuid),
  public.ss_msg_report(uuid), public.ss_mod_queue(uuid, int, timestamptz), public.ss_mod_act(uuid, text, int) TO authenticated;