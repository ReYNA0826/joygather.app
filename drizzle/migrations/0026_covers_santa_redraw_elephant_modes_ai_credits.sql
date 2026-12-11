-- Covers
CREATE POLICY covers_host_insert ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id='celebration-covers' AND public.is_celebration_host(((storage.foldername(name))[1])::uuid, auth.uid()));
CREATE POLICY covers_host_delete ON storage.objects FOR DELETE TO authenticated USING (bucket_id='celebration-covers' AND public.is_celebration_host(((storage.foldername(name))[1])::uuid, auth.uid()));
CREATE POLICY covers_participant_read ON storage.objects FOR SELECT TO authenticated USING (bucket_id='celebration-covers' AND public.is_celebration_participant(((storage.foldername(name))[1])::uuid, auth.uid()));

-- Notifications kinds
ALTER TABLE public.notifications DROP CONSTRAINT notifications_kind_check;
ALTER TABLE public.notifications ADD CONSTRAINT notifications_kind_check CHECK (kind IN ('rsvp','memory','celebration_updated','santa_drawn','santa_redrawn','santa_updated'));
ALTER TABLE public.notifications ADD COLUMN santa_group_id uuid REFERENCES public.ss_groups(id) ON DELETE CASCADE;
CREATE INDEX notifications_santa_idx ON public.notifications(santa_group_id);

-- Secret Santa: edit after draw; redraw; notices
DROP POLICY "Organizer edits open group" ON public.ss_groups;
CREATE POLICY "Organizer edits group" ON public.ss_groups FOR UPDATE TO authenticated USING (owner_id = auth.uid())
  WITH CHECK (owner_id = auth.uid() AND (celebration_id IS NULL OR public.is_celebration_host(celebration_id, auth.uid())));

CREATE FUNCTION public.ss_notify(_group uuid, _kind text) RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path=public AS $$
  INSERT INTO public.notifications(user_id, kind, santa_group_id, data)
  SELECT p.user_id, _kind, _group, jsonb_build_object('title', g.name) FROM public.ss_participants p JOIN public.ss_groups g ON g.id=p.group_id
  WHERE p.group_id=_group AND p.user_id <> g.owner_id $$;
REVOKE ALL ON FUNCTION public.ss_notify(uuid,text) FROM public,anon,authenticated;

CREATE FUNCTION public.ss_group_notify() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN
  IF NEW.status='drawn' AND OLD.status='open' THEN PERFORM public.ss_notify(NEW.id, CASE WHEN EXISTS(SELECT 1 FROM public.notifications WHERE santa_group_id=NEW.id AND kind='santa_drawn') THEN 'santa_redrawn' ELSE 'santa_drawn' END);
  ELSIF NEW.status='drawn' AND (NEW.exchange_at IS DISTINCT FROM OLD.exchange_at OR NEW.budget_min IS DISTINCT FROM OLD.budget_min OR NEW.budget_max IS DISTINCT FROM OLD.budget_max OR NEW.currency IS DISTINCT FROM OLD.currency) THEN PERFORM public.ss_notify(NEW.id,'santa_updated');
  END IF; RETURN NEW; END $$;
REVOKE ALL ON FUNCTION public.ss_group_notify() FROM public,anon,authenticated;
CREATE TRIGGER ss_groups_notify AFTER UPDATE ON public.ss_groups FOR EACH ROW EXECUTE FUNCTION public.ss_group_notify();

CREATE FUNCTION public.ss_reopen(_group uuid) RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE g public.ss_groups; BEGIN
  SELECT * INTO g FROM public.ss_groups WHERE id=_group FOR UPDATE;
  IF g.id IS NULL OR g.owner_id <> auth.uid() THEN RAISE EXCEPTION 'not allowed' USING ERRCODE='42501'; END IF;
  IF g.status <> 'drawn' THEN RETURN 'open'; END IF;
  DELETE FROM public.ss_assignments WHERE group_id=_group;
  UPDATE public.ss_groups SET status='open', drawn_at=NULL WHERE id=_group;
  RETURN 'ok'; END $$;
REVOKE ALL ON FUNCTION public.ss_reopen(uuid) FROM public,anon;
GRANT EXECUTE ON FUNCTION public.ss_reopen(uuid) TO authenticated;

-- Elephant modes
ALTER TABLE public.we_games ADD COLUMN mode text NOT NULL DEFAULT 'classic' CHECK (mode IN ('classic','magic_dice','magic_wheel','mystery_gifts','left_right_story'));
ALTER TABLE public.we_games ADD COLUMN last_twist jsonb;

CREATE FUNCTION public.we_mode_premium() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN
  IF NEW.mode <> 'classic' AND NOT public.billing_has_premium(NEW.owner_id) THEN RAISE EXCEPTION 'billing_premium_required' USING ERRCODE='42501'; END IF;
  RETURN NEW; END $$;
REVOKE ALL ON FUNCTION public.we_mode_premium() FROM public,anon,authenticated;
CREATE TRIGGER we_games_mode_premium BEFORE INSERT ON public.we_games FOR EACH ROW EXECUTE FUNCTION public.we_mode_premium();

CREATE FUNCTION public.we_set_mode(_game uuid, _mode text) RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE g public.we_games; BEGIN
  IF NOT public.we_is_host(_game) THEN RETURN 'forbidden'; END IF;
  SELECT * INTO g FROM public.we_games WHERE id=_game FOR UPDATE;
  IF g.status <> 'lobby' THEN RETURN 'started'; END IF;
  IF _mode NOT IN ('classic','magic_dice','magic_wheel','mystery_gifts','left_right_story') THEN RETURN 'invalid'; END IF;
  IF _mode <> 'classic' AND NOT public.billing_has_premium(g.owner_id) THEN RETURN 'premium'; END IF;
  UPDATE public.we_games SET mode=_mode, version=version+1 WHERE id=_game; RETURN 'ok'; END $$;

-- Rotates every owned, unlocked gift one seat (dir 1 = left/next seat, -1 = right).
CREATE FUNCTION public.we_rotate(_game uuid, _dir int) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE n int; BEGIN
  SELECT count(*) INTO n FROM public.we_players WHERE game_id=_game AND seat IS NOT NULL;
  IF n < 2 THEN RETURN; END IF;
  UPDATE public.we_gifts x SET owner_id = q.id FROM public.we_players o, public.we_players q
   WHERE x.game_id=_game AND x.status='open' AND x.owner_id=o.id AND o.game_id=_game AND q.game_id=_game
     AND q.seat = ((o.seat - 1 + _dir + n) % n) + 1;
END $$;
REVOKE ALL ON FUNCTION public.we_rotate(uuid,int) FROM public,anon,authenticated;

-- Applies a server-chosen twist. _action only used by left_right_story ('left'|'right').
CREATE FUNCTION public.we_twist(_game uuid, _version int, _action text DEFAULT NULL) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE g public.we_games; v int; eff text; tw jsonb; gift uuid; a uuid; b uuid; oa uuid; ob uuid;
  dice text[] := ARRAY['pass_left','pass_right','lock','mystery','swap','keep'];
  wheel text[] := ARRAY['pass_left','keep','pass_right','lock','swap','mystery','pass_left','pass_right'];
BEGIN
  IF NOT public.we_is_host(_game) THEN RETURN jsonb_build_object('error','forbidden'); END IF;
  PERFORM public.we_tick(_game);
  SELECT * INTO g FROM public.we_games WHERE id=_game FOR UPDATE;
  IF g.version <> _version THEN RETURN jsonb_build_object('error','stale'); END IF;
  IF g.mode='classic' THEN RETURN jsonb_build_object('error','classic'); END IF;
  IF g.status NOT IN ('playing','final_swap','finished') THEN RETURN jsonb_build_object('error','not_running'); END IF;
  IF g.mode='magic_dice' THEN v := 1 + floor(random()*6)::int; eff := dice[v];
  ELSIF g.mode='magic_wheel' THEN v := floor(random()*8)::int; eff := wheel[v+1];
  ELSIF g.mode='mystery_gifts' THEN eff := 'mystery';
  ELSE IF _action NOT IN ('left','right') THEN RETURN jsonb_build_object('error','invalid'); END IF; eff := 'pass_'||_action; END IF;
  IF eff='mystery' THEN
    IF g.status <> 'playing' OR EXISTS(SELECT 1 FROM public.we_gifts WHERE game_id=_game AND owner_id=g.current_player_id) THEN eff := 'keep';
    ELSE SELECT id INTO gift FROM public.we_gifts WHERE game_id=_game AND status='closed' ORDER BY random() LIMIT 1;
      IF gift IS NULL THEN eff := 'keep'; END IF; END IF;
  END IF;
  IF eff='pass_left' THEN PERFORM public.we_rotate(_game,1);
  ELSIF eff='pass_right' THEN PERFORM public.we_rotate(_game,-1);
  ELSIF eff='lock' THEN UPDATE public.we_gifts SET status='locked' WHERE game_id=_game AND status='open' AND owner_id=g.current_player_id;
  ELSIF eff='swap' THEN
    SELECT id, owner_id INTO a, oa FROM public.we_gifts WHERE game_id=_game AND status='open' AND owner_id IS NOT NULL ORDER BY random() LIMIT 1;
    SELECT id, owner_id INTO b, ob FROM public.we_gifts WHERE game_id=_game AND status='open' AND owner_id IS NOT NULL AND id <> a ORDER BY random() LIMIT 1;
    IF b IS NULL THEN eff := 'keep'; ELSE UPDATE public.we_gifts SET owner_id=ob WHERE id=a; UPDATE public.we_gifts SET owner_id=oa WHERE id=b; END IF;
  END IF;
  tw := jsonb_build_object('mode',g.mode,'value',v,'effect',eff,'gift',(SELECT number FROM public.we_gifts WHERE id=gift),'seq',coalesce((g.last_twist->>'seq')::int,0)+1);
  UPDATE public.we_games SET last_twist=tw WHERE id=_game;
  IF eff='mystery' THEN PERFORM public.we_open_for(_game, g.current_player_id, gift, 'mystery_open');
  ELSE UPDATE public.we_games SET version=version+1 WHERE id=_game; END IF;
  INSERT INTO public.we_events(game_id,kind) VALUES(_game,'twist_'||eff);
  RETURN tw;
END $$;
REVOKE ALL ON FUNCTION public.we_set_mode(uuid,text), public.we_twist(uuid,int,text) FROM public,anon;
GRANT EXECUTE ON FUNCTION public.we_set_mode(uuid,text), public.we_twist(uuid,int,text) TO authenticated;

-- Snapshot exposes mode + last twist (public display facts only)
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
      'mode', g.mode, 'last_twist', g.last_twist,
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

-- Joy AI credits
CREATE TABLE public.ai_credit_uses (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL, feature text NOT NULL, used_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX ai_credit_uses_user_idx ON public.ai_credit_uses(user_id, used_at);
ALTER TABLE public.ai_credit_uses ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.ai_credit_uses FROM anon, authenticated;
GRANT SELECT ON public.ai_credit_uses TO authenticated;
GRANT ALL ON public.ai_credit_uses TO service_role;
CREATE POLICY ai_uses_read_own ON public.ai_credit_uses FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));

CREATE FUNCTION public.ai_credit_status() RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
  SELECT jsonb_build_object('limit', CASE WHEN public.billing_has_premium(auth.uid()) THEN 30 ELSE 3 END,
    'used', (SELECT count(*) FROM public.ai_credit_uses WHERE user_id=auth.uid() AND used_at >= date_trunc('month', now() AT TIME ZONE 'UTC') AT TIME ZONE 'UTC'),
    'resets_at', (date_trunc('month', now() AT TIME ZONE 'UTC') + interval '1 month') AT TIME ZONE 'UTC') $$;

CREATE FUNCTION public.ai_take_credit(_feature text) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE lim int; used int; _id uuid; BEGIN
  IF auth.uid() IS NULL OR coalesce((auth.jwt()->>'is_anonymous')::boolean,false) THEN RAISE EXCEPTION 'not_authenticated'; END IF;
  PERFORM pg_advisory_xact_lock(hashtext('ai_credit:'||auth.uid()::text));
  lim := CASE WHEN public.billing_has_premium(auth.uid()) THEN 30 ELSE 3 END;
  SELECT count(*) INTO used FROM public.ai_credit_uses WHERE user_id=auth.uid() AND used_at >= date_trunc('month', now() AT TIME ZONE 'UTC') AT TIME ZONE 'UTC';
  IF used >= lim THEN RETURN NULL; END IF;
  INSERT INTO public.ai_credit_uses(user_id, feature) VALUES (auth.uid(), left(_feature,40)) RETURNING id INTO _id;
  RETURN _id; END $$;

CREATE FUNCTION public.ai_refund_credit(_id uuid) RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path=public AS $$
  DELETE FROM public.ai_credit_uses WHERE id=_id AND user_id=auth.uid() AND used_at > now() - interval '15 minutes' $$;
REVOKE ALL ON FUNCTION public.ai_credit_status(), public.ai_take_credit(text), public.ai_refund_credit(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.ai_credit_status(), public.ai_take_credit(text), public.ai_refund_credit(uuid) TO authenticated;

-- Account erasure also clears AI usage
CREATE OR REPLACE FUNCTION public.account_erase_ai(_user uuid) RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path=public AS $$ DELETE FROM public.ai_credit_uses WHERE user_id=_user $$;
REVOKE ALL ON FUNCTION public.account_erase_ai(uuid) FROM public,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.account_erase_ai(uuid) TO service_role;