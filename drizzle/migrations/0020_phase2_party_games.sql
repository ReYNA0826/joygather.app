CREATE TABLE public.pg_games (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), owner_id uuid NOT NULL, mode text NOT NULL CHECK(mode IN ('wheel','voting')),
 name text NOT NULL CHECK(char_length(name) BETWEEN 1 AND 100), config jsonb NOT NULL,
 join_code text NOT NULL UNIQUE, screen_code text NOT NULL UNIQUE DEFAULT encode(extensions.gen_random_bytes(12),'hex'),
 status text NOT NULL DEFAULT 'lobby' CHECK(status IN ('lobby','playing','reveal','finished')),
 version int NOT NULL DEFAULT 0, round_index int NOT NULL DEFAULT -1, created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, DELETE ON public.pg_games TO authenticated; GRANT ALL ON public.pg_games TO service_role;
ALTER TABLE public.pg_games ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Host reads own party games" ON public.pg_games FOR SELECT TO authenticated USING(owner_id=(select auth.uid()));
CREATE POLICY "Host deletes own party games" ON public.pg_games FOR DELETE TO authenticated USING(owner_id=(select auth.uid()));
CREATE INDEX pg_games_owner_created_idx ON public.pg_games(owner_id,created_at DESC);
CREATE TABLE public.pg_players (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), game_id uuid NOT NULL REFERENCES public.pg_games(id) ON DELETE CASCADE,
 name text NOT NULL CHECK(char_length(name) BETWEEN 1 AND 40), token_hash text NOT NULL UNIQUE,
 seat int NOT NULL, score int NOT NULL DEFAULT 0, joined_at timestamptz NOT NULL DEFAULT now(), UNIQUE(game_id,seat)
);
GRANT ALL ON public.pg_players TO service_role;
REVOKE ALL ON public.pg_players FROM anon,authenticated;
ALTER TABLE public.pg_players ENABLE ROW LEVEL SECURITY;
CREATE UNIQUE INDEX pg_players_name_idx ON public.pg_players(game_id,lower(name));
CREATE TABLE public.pg_rounds (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), game_id uuid NOT NULL REFERENCES public.pg_games(id) ON DELETE CASCADE,
 position int NOT NULL, prompt text NOT NULL, options text[] NOT NULL, segment int,
 player_id uuid REFERENCES public.pg_players(id) ON DELETE CASCADE, resolved boolean NOT NULL DEFAULT false,
 awarded int NOT NULL DEFAULT 0, UNIQUE(game_id,position)
);
GRANT ALL ON public.pg_rounds TO service_role; REVOKE ALL ON public.pg_rounds FROM anon,authenticated;
ALTER TABLE public.pg_rounds ENABLE ROW LEVEL SECURITY; CREATE INDEX pg_rounds_player_idx ON public.pg_rounds(player_id);
CREATE TABLE public.pg_votes (
 round_id uuid NOT NULL REFERENCES public.pg_rounds(id) ON DELETE CASCADE,
 player_id uuid NOT NULL REFERENCES public.pg_players(id) ON DELETE CASCADE, choice int NOT NULL,
 PRIMARY KEY(round_id,player_id)
);
GRANT ALL ON public.pg_votes TO service_role; REVOKE ALL ON public.pg_votes FROM anon,authenticated;
ALTER TABLE public.pg_votes ENABLE ROW LEVEL SECURITY; CREATE INDEX pg_votes_player_idx ON public.pg_votes(player_id);

CREATE FUNCTION public.pg_player(_token text) RETURNS public.pg_players LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT * FROM public.pg_players WHERE char_length(_token)=64 AND token_hash=public.hash_invite_token(_token) LIMIT 1
$$;
CREATE FUNCTION public.pg_snapshot(_game uuid,_audience text,_player uuid) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE g public.pg_games; r public.pg_rounds;
BEGIN
 SELECT * INTO g FROM public.pg_games WHERE id=_game; IF g.id IS NULL THEN RETURN NULL; END IF;
 SELECT * INTO r FROM public.pg_rounds WHERE game_id=g.id AND position=g.round_index;
 RETURN jsonb_build_object('id',g.id,'name',g.name,'mode',g.mode,'status',g.status,'version',g.version,
 'index',g.round_index,'total',CASE WHEN g.mode='voting' THEN jsonb_array_length(g.config) ELSE NULL END,
 'join_code',CASE WHEN _audience='host' OR g.status='lobby' THEN g.join_code END,
 'screen_code',CASE WHEN _audience='host' THEN g.screen_code END,
 'round',CASE WHEN r.id IS NOT NULL THEN jsonb_build_object('id',r.id,'prompt',r.prompt,'options',to_jsonb(r.options),'segment',r.segment,'player_id',r.player_id,'resolved',r.resolved,'awarded',r.awarded,
 'voted',(SELECT count(*) FROM public.pg_votes WHERE round_id=r.id),
 'counts',CASE WHEN r.resolved AND g.mode='voting' THEN (SELECT jsonb_agg((SELECT count(*) FROM public.pg_votes v WHERE v.round_id=r.id AND v.choice=i) ORDER BY i) FROM generate_series(0,array_length(r.options,1)-1) i) END) END,
 'players',coalesce((SELECT jsonb_agg(jsonb_build_object('id',p.id,'name',p.name,'score',p.score) ORDER BY p.score DESC,p.seat) FROM public.pg_players p WHERE game_id=g.id),'[]'::jsonb),
 'me',CASE WHEN _player IS NOT NULL THEN (SELECT jsonb_build_object('id',p.id,'name',p.name,'score',p.score,'choice',(SELECT choice FROM public.pg_votes WHERE round_id=r.id AND player_id=p.id)) FROM public.pg_players p WHERE p.id=_player AND p.game_id=g.id) END);
END $$;
CREATE FUNCTION public.pg_create(_mode text,_name text,_config jsonb) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,extensions AS $$
DECLARE _id uuid; _c text; _q jsonb; _o jsonb;
BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'forbidden' USING ERRCODE='42501'; END IF;
 IF _mode IS NULL OR _mode NOT IN ('wheel','voting') OR _config IS NULL OR jsonb_typeof(_config)<>'array' THEN RAISE EXCEPTION 'invalid'; END IF;
 IF _mode='wheel' THEN
  IF jsonb_array_length(_config)<>8 THEN RAISE EXCEPTION 'eight_challenges'; END IF;
  FOR _o IN SELECT * FROM jsonb_array_elements(_config) LOOP
   IF jsonb_typeof(_o)<>'string' OR char_length(btrim(_o#>>'{}')) NOT BETWEEN 1 AND 200 THEN RAISE EXCEPTION 'invalid'; END IF;
  END LOOP;
 ELSE
  IF jsonb_array_length(_config) NOT BETWEEN 1 AND 20 THEN RAISE EXCEPTION 'invalid'; END IF;
  FOR _q IN SELECT * FROM jsonb_array_elements(_config) LOOP
   IF coalesce(jsonb_typeof(_q->'prompt'),'')<>'string' OR char_length(btrim(_q->>'prompt')) NOT BETWEEN 1 AND 200 OR coalesce(jsonb_typeof(_q->'options'),'')<>'array' THEN RAISE EXCEPTION 'invalid'; END IF;
   IF jsonb_array_length(_q->'options') NOT BETWEEN 2 AND 8 THEN RAISE EXCEPTION 'invalid'; END IF;
   FOR _o IN SELECT * FROM jsonb_array_elements(_q->'options') LOOP
    IF jsonb_typeof(_o)<>'string' OR char_length(btrim(_o#>>'{}')) NOT BETWEEN 1 AND 80 THEN RAISE EXCEPTION 'invalid'; END IF;
   END LOOP;
  END LOOP;
 END IF;
 LOOP
 _c:=upper(substr(translate(encode(extensions.gen_random_bytes(8),'base64'),'+/=0O1IL',''),1,6));
 EXIT WHEN char_length(_c)=6 AND NOT EXISTS(SELECT 1 FROM public.pg_games WHERE join_code=_c);
 END LOOP;
 INSERT INTO public.pg_games(owner_id,mode,name,config,join_code) VALUES(auth.uid(),_mode,btrim(coalesce(_name,'')),_config,_c) RETURNING id INTO _id; RETURN _id;
END $$;
CREATE FUNCTION public.pg_lookup(_code text) RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT jsonb_build_object('id',id,'name',name,'mode',mode,'status',status) FROM public.pg_games WHERE join_code=upper(btrim(_code))
$$;
CREATE FUNCTION public.pg_join(_code text,_name text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,extensions AS $$
DECLARE g public.pg_games; _n text:=btrim(coalesce(_name,'')); _t text:=encode(extensions.gen_random_bytes(32),'hex'); _seat int;
BEGIN
 IF char_length(_n) NOT BETWEEN 1 AND 40 THEN RETURN jsonb_build_object('error','name'); END IF;
 SELECT * INTO g FROM public.pg_games WHERE join_code=upper(btrim(_code)) FOR UPDATE;
 IF g.id IS NULL THEN RETURN jsonb_build_object('error','not_found'); END IF;
 IF g.status<>'lobby' THEN RETURN jsonb_build_object('error','started'); END IF;
 SELECT count(*) INTO _seat FROM public.pg_players WHERE game_id=g.id;
 IF _seat>=60 THEN RETURN jsonb_build_object('error','full'); END IF;
 IF EXISTS(SELECT 1 FROM public.pg_players WHERE game_id=g.id AND lower(name)=lower(_n)) THEN RETURN jsonb_build_object('error','name_taken'); END IF;
 INSERT INTO public.pg_players(game_id,name,seat,token_hash) VALUES(g.id,_n,_seat,public.hash_invite_token(_t));
 UPDATE public.pg_games SET version=version+1 WHERE id=g.id;
 RETURN jsonb_build_object('game_id',g.id,'token',_t);
END $$;
CREATE FUNCTION public.pg_host(_game uuid) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
BEGIN IF NOT EXISTS(SELECT 1 FROM public.pg_games WHERE id=_game AND owner_id=auth.uid()) THEN RETURN NULL; END IF;
RETURN public.pg_snapshot(_game,'host',NULL); END $$;
CREATE FUNCTION public.pg_state(_token text) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE p public.pg_players; BEGIN p:=public.pg_player(_token); IF p.id IS NULL THEN RETURN NULL; END IF; RETURN public.pg_snapshot(p.game_id,'player',p.id); END $$;
CREATE FUNCTION public.pg_screen(_code text) RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT public.pg_snapshot(id,'screen',NULL) FROM public.pg_games WHERE screen_code=_code AND char_length(_code)=24
$$;
CREATE FUNCTION public.pg_step(_game uuid,_action text,_version int) RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE g public.pg_games; r public.pg_rounds; _i int; _s int; _p uuid; _opts text[]; _q jsonb;
BEGIN
 IF _action IS NULL OR _version IS NULL THEN RETURN 'invalid'; END IF;
 SELECT * INTO g FROM public.pg_games WHERE id=_game AND owner_id=auth.uid() FOR UPDATE;
 IF g.id IS NULL THEN RAISE EXCEPTION 'forbidden' USING ERRCODE='42501'; END IF;
 IF g.version<>_version THEN RETURN 'stale'; END IF;
 SELECT * INTO r FROM public.pg_rounds WHERE game_id=g.id AND position=g.round_index;
 IF _action='end' AND g.status<>'finished' THEN
  UPDATE public.pg_rounds SET resolved=true WHERE game_id=g.id AND NOT resolved;
  UPDATE public.pg_games SET status='finished',version=version+1 WHERE id=g.id; RETURN 'ok';
 END IF;
 IF _action='start' AND g.status='lobby' THEN
  IF NOT EXISTS(SELECT 1 FROM public.pg_players WHERE game_id=g.id) THEN RETURN 'no_players'; END IF;
  UPDATE public.pg_games SET status='playing',version=version+1 WHERE id=g.id;
  IF g.mode='wheel' THEN RETURN 'ok'; END IF;
  _i:=0;
 ELSIF g.mode='voting' AND _action='next' AND g.status='reveal' THEN
  _i:=g.round_index+1;
  IF _i>=jsonb_array_length(g.config) THEN UPDATE public.pg_games SET status='finished',version=version+1 WHERE id=g.id; RETURN 'ok'; END IF;
 ELSIF g.mode='voting' AND _action='reveal' AND g.status='playing' THEN
  UPDATE public.pg_rounds SET resolved=true WHERE id=r.id;
  UPDATE public.pg_games SET status='reveal',version=version+1 WHERE id=g.id; RETURN 'ok';
 ELSIF g.mode='wheel' AND _action='spin' AND g.status='playing' THEN
  IF r.id IS NOT NULL AND NOT r.resolved THEN RETURN 'unresolved'; END IF;
  _i:=g.round_index+1; _s:=floor(random()*8)::int;
  SELECT id INTO _p FROM public.pg_players WHERE game_id=g.id ORDER BY seat OFFSET (_i % (SELECT count(*) FROM public.pg_players WHERE game_id=g.id)) LIMIT 1;
  SELECT array_agg(value) INTO _opts FROM jsonb_array_elements_text(g.config);
  INSERT INTO public.pg_rounds(game_id,position,prompt,options,segment,player_id) VALUES(g.id,_i,_opts[_s+1],_opts,_s,_p);
  UPDATE public.pg_games SET round_index=_i,version=version+1 WHERE id=g.id; RETURN 'ok';
 ELSIF g.mode='wheel' AND _action IN ('complete','skip') AND g.status='playing' AND r.id IS NOT NULL AND NOT r.resolved THEN
  UPDATE public.pg_rounds SET resolved=true,awarded=CASE WHEN _action='complete' THEN 100 ELSE 0 END WHERE id=r.id;
  UPDATE public.pg_players SET score=score+CASE WHEN _action='complete' THEN 100 ELSE 0 END WHERE id=r.player_id;
  UPDATE public.pg_games SET version=version+1 WHERE id=g.id; RETURN 'ok';
 ELSE RETURN 'invalid'; END IF;
 _q:=g.config->_i; SELECT array_agg(value) INTO _opts FROM jsonb_array_elements_text(_q->'options');
 INSERT INTO public.pg_rounds(game_id,position,prompt,options) VALUES(g.id,_i,_q->>'prompt',_opts);
 UPDATE public.pg_games SET round_index=_i,status='playing',version=version+1 WHERE id=g.id; RETURN 'ok';
END $$;
CREATE FUNCTION public.pg_vote(_token text,_round uuid,_choice int) RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE p public.pg_players; g public.pg_games; r public.pg_rounds;
BEGIN
 p:=public.pg_player(_token); IF p.id IS NULL THEN RETURN 'forbidden'; END IF;
 SELECT * INTO g FROM public.pg_games WHERE id=p.game_id FOR UPDATE;
 SELECT * INTO r FROM public.pg_rounds WHERE id=_round AND game_id=g.id AND position=g.round_index;
 IF g.mode<>'voting' OR g.status<>'playing' OR r.id IS NULL OR r.resolved THEN RETURN 'closed'; END IF;
 IF _choice IS NULL OR _choice NOT BETWEEN 0 AND array_length(r.options,1)-1 THEN RETURN 'invalid'; END IF;
 IF EXISTS(SELECT 1 FROM public.pg_votes WHERE round_id=r.id AND player_id=p.id) THEN RETURN 'already'; END IF;
 INSERT INTO public.pg_votes(round_id,player_id,choice) VALUES(r.id,p.id,_choice); RETURN 'ok';
END $$;
REVOKE EXECUTE ON FUNCTION public.pg_player(text), public.pg_snapshot(uuid,text,uuid) FROM public,anon,authenticated;
REVOKE EXECUTE ON FUNCTION public.pg_create(text,text,jsonb),public.pg_host(uuid),public.pg_step(uuid,text,int) FROM public,anon;
GRANT EXECUTE ON FUNCTION public.pg_create(text,text,jsonb),public.pg_host(uuid),public.pg_step(uuid,text,int) TO authenticated;
REVOKE EXECUTE ON FUNCTION public.pg_lookup(text),public.pg_join(text,text),public.pg_state(text),public.pg_screen(text),public.pg_vote(text,uuid,int) FROM public;
GRANT EXECUTE ON FUNCTION public.pg_lookup(text),public.pg_join(text,text),public.pg_state(text),public.pg_screen(text),public.pg_vote(text,uuid,int) TO anon,authenticated;

CREATE FUNCTION public.party_screens() RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT coalesce(jsonb_agg(jsonb_build_object('id',id,'name',name,'kind',kind,'status',status,'code',screen_code) ORDER BY created_at DESC),'[]'::jsonb) FROM (
 SELECT id,name,'wheel'::text kind,status,screen_code,created_at FROM public.pg_games WHERE owner_id=auth.uid() AND mode='wheel'
 UNION ALL SELECT id,name,'voting',status,screen_code,created_at FROM public.pg_games WHERE owner_id=auth.uid() AND mode='voting'
 UNION ALL SELECT id,name,'trivia',status,screen_code,created_at FROM public.tq_games WHERE owner_id=auth.uid()
 UNION ALL SELECT id,name,'bingo',status,screen_code,created_at FROM public.bg_games WHERE owner_id=auth.uid()
 UNION ALL SELECT id,name,'elephant',status,screen_code,created_at FROM public.we_games WHERE owner_id=auth.uid()) s
$$;
CREATE FUNCTION public.party_leaderboards() RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT coalesce(jsonb_agg(jsonb_build_object('id',id,'name',name,'kind',kind,'status',status,'players',players) ORDER BY created_at DESC),'[]'::jsonb) FROM (
 SELECT g.id,g.name,'trivia'::text kind,g.status,g.created_at,(SELECT coalesce(jsonb_agg(jsonb_build_object('id',p.id,'name',p.name,'score',p.score,'rank',NULL) ORDER BY p.score DESC,p.joined_at),'[]'::jsonb) FROM public.tq_players p WHERE game_id=g.id) players FROM public.tq_games g WHERE owner_id=auth.uid()
 UNION ALL SELECT g.id,g.name,'bingo',g.status,g.created_at,(SELECT coalesce(jsonb_agg(jsonb_build_object('id',p.id,'name',p.name,'score',NULL,'rank',p.bingo_rank) ORDER BY p.bingo_rank NULLS LAST,p.joined_at),'[]'::jsonb) FROM public.bg_players p WHERE game_id=g.id) FROM public.bg_games g WHERE owner_id=auth.uid()
 UNION ALL SELECT g.id,g.name,'wheel',g.status,g.created_at,(SELECT coalesce(jsonb_agg(jsonb_build_object('id',p.id,'name',p.name,'score',p.score,'rank',NULL) ORDER BY p.score DESC,p.seat),'[]'::jsonb) FROM public.pg_players p WHERE game_id=g.id) FROM public.pg_games g WHERE owner_id=auth.uid() AND mode='wheel') s
$$;
REVOKE EXECUTE ON FUNCTION public.party_screens(),public.party_leaderboards() FROM public,anon;
GRANT EXECUTE ON FUNCTION public.party_screens(),public.party_leaderboards() TO authenticated;
