CREATE TABLE public.jg_wishes (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), celebration_id uuid NOT NULL REFERENCES public.celebrations(id) ON DELETE CASCADE,
 author_id uuid NOT NULL, kind text NOT NULL CHECK(kind IN ('wish','thanks')),
 message text NOT NULL CHECK(char_length(btrim(message)) BETWEEN 1 AND 500), created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT,INSERT,DELETE ON public.jg_wishes TO authenticated;
GRANT ALL ON public.jg_wishes TO service_role;
ALTER TABLE public.jg_wishes ENABLE ROW LEVEL SECURITY;
CREATE POLICY wishes_read ON public.jg_wishes FOR SELECT TO authenticated USING (public.is_celebration_participant(celebration_id,(SELECT auth.uid())));
CREATE POLICY wishes_add ON public.jg_wishes FOR INSERT TO authenticated WITH CHECK(author_id=(SELECT auth.uid()) AND public.is_celebration_participant(celebration_id,(SELECT auth.uid())));
CREATE POLICY wishes_delete ON public.jg_wishes FOR DELETE TO authenticated USING (author_id=(SELECT auth.uid()) OR public.is_celebration_host(celebration_id,(SELECT auth.uid())));
CREATE INDEX jg_wishes_celebration_idx ON public.jg_wishes(celebration_id,created_at);
CREATE INDEX jg_wishes_author_idx ON public.jg_wishes(author_id);

CREATE TABLE public.jg_capsules (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), celebration_id uuid NOT NULL REFERENCES public.celebrations(id) ON DELETE CASCADE,
 creator_id uuid NOT NULL, title text NOT NULL CHECK(char_length(btrim(title)) BETWEEN 1 AND 120), opens_at timestamptz NOT NULL, created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT,DELETE ON public.jg_capsules TO authenticated;
GRANT ALL ON public.jg_capsules TO service_role;
ALTER TABLE public.jg_capsules ENABLE ROW LEVEL SECURITY;
CREATE POLICY capsules_read ON public.jg_capsules FOR SELECT TO authenticated USING (public.is_celebration_participant(celebration_id,(SELECT auth.uid())));
CREATE POLICY capsules_delete ON public.jg_capsules FOR DELETE TO authenticated USING(public.is_celebration_host(celebration_id,(SELECT auth.uid())));
CREATE INDEX jg_capsules_celebration_idx ON public.jg_capsules(celebration_id,created_at);
CREATE INDEX jg_capsules_creator_idx ON public.jg_capsules(creator_id);
CREATE TABLE public.jg_capsule_entries (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), capsule_id uuid NOT NULL REFERENCES public.jg_capsules(id) ON DELETE CASCADE,
 author_id uuid NOT NULL, message text NOT NULL CHECK(char_length(btrim(message)) BETWEEN 1 AND 2000), created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.jg_capsule_entries TO service_role;
ALTER TABLE public.jg_capsule_entries ENABLE ROW LEVEL SECURITY;
CREATE INDEX jg_capsule_entries_capsule_idx ON public.jg_capsule_entries(capsule_id,created_at);
CREATE INDEX jg_capsule_entries_author_idx ON public.jg_capsule_entries(author_id);

CREATE TABLE public.jg_advent_calendars (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), celebration_id uuid NOT NULL UNIQUE REFERENCES public.celebrations(id) ON DELETE CASCADE,
 creator_id uuid NOT NULL, title text NOT NULL CHECK(char_length(btrim(title)) BETWEEN 1 AND 120), year int NOT NULL CHECK(year BETWEEN 2020 AND 2100), timezone text NOT NULL, created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT,DELETE ON public.jg_advent_calendars TO authenticated;
GRANT ALL ON public.jg_advent_calendars TO service_role;
ALTER TABLE public.jg_advent_calendars ENABLE ROW LEVEL SECURITY;
CREATE POLICY advent_read ON public.jg_advent_calendars FOR SELECT TO authenticated USING(public.is_celebration_participant(celebration_id,(SELECT auth.uid())));
CREATE POLICY advent_delete ON public.jg_advent_calendars FOR DELETE TO authenticated USING(public.is_celebration_host(celebration_id,(SELECT auth.uid())));
CREATE INDEX jg_advent_creator_idx ON public.jg_advent_calendars(creator_id);
CREATE TABLE public.jg_advent_doors (
 calendar_id uuid NOT NULL REFERENCES public.jg_advent_calendars(id) ON DELETE CASCADE,
 day int NOT NULL CHECK(day BETWEEN 1 AND 24), title text NOT NULL DEFAULT '' CHECK(char_length(title)<=120),
 message text NOT NULL DEFAULT '' CHECK(char_length(message)<=2000), PRIMARY KEY(calendar_id,day)
);
GRANT ALL ON public.jg_advent_doors TO service_role;
ALTER TABLE public.jg_advent_doors ENABLE ROW LEVEL SECURITY;
CREATE TABLE public.jg_advent_openings (
 calendar_id uuid NOT NULL, day int NOT NULL, user_id uuid NOT NULL, opened_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(calendar_id,day,user_id), FOREIGN KEY(calendar_id,day) REFERENCES public.jg_advent_doors(calendar_id,day) ON DELETE CASCADE
);
GRANT ALL ON public.jg_advent_openings TO service_role;
ALTER TABLE public.jg_advent_openings ENABLE ROW LEVEL SECURITY;
CREATE INDEX jg_advent_openings_user_idx ON public.jg_advent_openings(user_id);

CREATE FUNCTION public.jg_spaces() RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT coalesce(jsonb_agg(jsonb_build_object('id',c.id,'title',c.title,'timezone',c.timezone,'is_host',public.is_celebration_host(c.id,auth.uid())) ORDER BY c.starts_at DESC),'[]'::jsonb)
 FROM public.celebrations c WHERE auth.uid() IS NOT NULL AND public.is_celebration_participant(c.id,auth.uid())
$$;
CREATE FUNCTION public.jg_tree(_cid uuid) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF auth.uid() IS NULL OR NOT public.is_celebration_participant(_cid,auth.uid()) THEN RETURN NULL; END IF;
 RETURN coalesce((SELECT jsonb_agg(jsonb_build_object('id',w.id,'kind',w.kind,'message',w.message,'author',p.display_name,'mine',w.author_id=auth.uid(),'created_at',w.created_at) ORDER BY w.created_at) FROM (SELECT * FROM public.jg_wishes WHERE celebration_id=_cid ORDER BY created_at LIMIT 200) w LEFT JOIN public.profiles p ON p.id=w.author_id),'[]'::jsonb);
END $$;
CREATE FUNCTION public.jg_capsule_create(_cid uuid,_title text,_opens_at timestamptz) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE _id uuid;
BEGIN
 IF auth.uid() IS NULL OR NOT public.is_celebration_host(_cid,auth.uid()) THEN RAISE EXCEPTION 'forbidden' USING ERRCODE='42501'; END IF;
 IF _opens_at IS NULL OR _opens_at<=now() OR char_length(btrim(coalesce(_title,''))) NOT BETWEEN 1 AND 120 THEN RAISE EXCEPTION 'invalid'; END IF;
 INSERT INTO public.jg_capsules(celebration_id,creator_id,title,opens_at) VALUES(_cid,auth.uid(),btrim(_title),_opens_at) RETURNING id INTO _id;
 RETURN _id;
END $$;
CREATE FUNCTION public.jg_capsule_add(_capsule uuid,_message text) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE c public.jg_capsules; _id uuid;
BEGIN
 SELECT * INTO c FROM public.jg_capsules WHERE id=_capsule FOR UPDATE;
 IF auth.uid() IS NULL OR c.id IS NULL OR NOT public.is_celebration_participant(c.celebration_id,auth.uid()) THEN RAISE EXCEPTION 'forbidden' USING ERRCODE='42501'; END IF;
 IF now()>=c.opens_at THEN RAISE EXCEPTION 'closed'; END IF;
 IF char_length(btrim(coalesce(_message,''))) NOT BETWEEN 1 AND 2000 THEN RAISE EXCEPTION 'invalid'; END IF;
 INSERT INTO public.jg_capsule_entries(capsule_id,author_id,message) VALUES(c.id,auth.uid(),btrim(_message)) RETURNING id INTO _id;
 RETURN _id;
END $$;
CREATE FUNCTION public.jg_capsule_state(_cid uuid) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF auth.uid() IS NULL OR NOT public.is_celebration_participant(_cid,auth.uid()) THEN RETURN NULL; END IF;
 RETURN coalesce((SELECT jsonb_agg(jsonb_build_object('id',c.id,'title',c.title,'opens_at',c.opens_at,'locked',now()<c.opens_at,
 'count',(SELECT count(*) FROM public.jg_capsule_entries e WHERE e.capsule_id=c.id),
 'my_count',(SELECT count(*) FROM public.jg_capsule_entries e WHERE e.capsule_id=c.id AND e.author_id=auth.uid()),
 'entries',CASE WHEN now()>=c.opens_at THEN coalesce((SELECT jsonb_agg(jsonb_build_object('id',e.id,'message',e.message,'author',p.display_name) ORDER BY e.created_at) FROM public.jg_capsule_entries e LEFT JOIN public.profiles p ON p.id=e.author_id WHERE e.capsule_id=c.id),'[]'::jsonb) ELSE NULL END) ORDER BY c.created_at DESC)
 FROM (SELECT * FROM public.jg_capsules WHERE celebration_id=_cid ORDER BY created_at DESC LIMIT 100) c),'[]'::jsonb);
END $$;
CREATE FUNCTION public.jg_advent_create(_cid uuid,_title text,_year int) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE _id uuid; _tz text;
BEGIN
 IF auth.uid() IS NULL OR NOT public.is_celebration_host(_cid,auth.uid()) THEN RAISE EXCEPTION 'forbidden' USING ERRCODE='42501'; END IF;
 IF _year IS NULL OR _year NOT BETWEEN 2020 AND 2100 OR char_length(btrim(coalesce(_title,''))) NOT BETWEEN 1 AND 120 THEN RAISE EXCEPTION 'invalid'; END IF;
 SELECT timezone INTO _tz FROM public.celebrations WHERE id=_cid;
 IF NOT EXISTS(SELECT 1 FROM pg_catalog.pg_timezone_names WHERE name=_tz) THEN RAISE EXCEPTION 'invalid'; END IF;
 INSERT INTO public.jg_advent_calendars(celebration_id,creator_id,title,year,timezone) VALUES(_cid,auth.uid(),btrim(_title),_year,_tz) RETURNING id INTO _id;
 INSERT INTO public.jg_advent_doors(calendar_id,day) SELECT _id,i FROM generate_series(1,24) i;
 RETURN _id;
END $$;
CREATE FUNCTION public.jg_advent_save(_calendar uuid,_day int,_title text,_message text) RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE c public.jg_advent_calendars;
BEGIN
 SELECT * INTO c FROM public.jg_advent_calendars WHERE id=_calendar FOR UPDATE;
 IF auth.uid() IS NULL OR c.id IS NULL OR NOT public.is_celebration_host(c.celebration_id,auth.uid()) THEN RAISE EXCEPTION 'forbidden' USING ERRCODE='42501'; END IF;
 IF _day IS NULL OR _day NOT BETWEEN 1 AND 24 OR char_length(btrim(coalesce(_title,''))) NOT BETWEEN 1 AND 120 OR char_length(btrim(coalesce(_message,''))) NOT BETWEEN 1 AND 2000 THEN RAISE EXCEPTION 'invalid'; END IF;
 IF EXISTS(SELECT 1 FROM public.jg_advent_openings WHERE calendar_id=c.id AND day=_day) THEN RETURN 'opened'; END IF;
 UPDATE public.jg_advent_doors SET title=btrim(_title),message=btrim(_message) WHERE calendar_id=c.id AND day=_day;
 RETURN 'ok';
END $$;
CREATE FUNCTION public.jg_advent_open(_calendar uuid,_day int) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE c public.jg_advent_calendars; d public.jg_advent_doors;
BEGIN
 SELECT * INTO c FROM public.jg_advent_calendars WHERE id=_calendar FOR UPDATE;
 IF auth.uid() IS NULL OR c.id IS NULL OR NOT public.is_celebration_participant(c.celebration_id,auth.uid()) THEN RAISE EXCEPTION 'forbidden' USING ERRCODE='42501'; END IF;
 SELECT * INTO d FROM public.jg_advent_doors WHERE calendar_id=c.id AND day=_day;
 IF d.day IS NULL OR d.message='' THEN RETURN jsonb_build_object('error','empty'); END IF;
 IF now()<make_timestamptz(c.year,12,d.day,0,0,0,c.timezone) THEN RETURN jsonb_build_object('error','locked'); END IF;
 INSERT INTO public.jg_advent_openings(calendar_id,day,user_id) VALUES(c.id,d.day,auth.uid()) ON CONFLICT DO NOTHING;
 RETURN jsonb_build_object('day',d.day,'title',d.title,'message',d.message);
END $$;
CREATE FUNCTION public.jg_advent_state(_cid uuid) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE c public.jg_advent_calendars; _host boolean;
BEGIN
 IF auth.uid() IS NULL OR NOT public.is_celebration_participant(_cid,auth.uid()) THEN RETURN NULL; END IF;
 SELECT * INTO c FROM public.jg_advent_calendars WHERE celebration_id=_cid;
 IF c.id IS NULL THEN RETURN NULL; END IF;
 _host:=public.is_celebration_host(_cid,auth.uid());
 RETURN jsonb_build_object('id',c.id,'title',c.title,'year',c.year,'timezone',c.timezone,'doors',
 (SELECT jsonb_agg(jsonb_build_object('day',d.day,'configured',d.message<>'','available',now()>=make_timestamptz(c.year,12,d.day,0,0,0,c.timezone),
 'opened',EXISTS(SELECT 1 FROM public.jg_advent_openings o WHERE o.calendar_id=c.id AND o.day=d.day AND o.user_id=auth.uid()),
 'title',CASE WHEN _host OR EXISTS(SELECT 1 FROM public.jg_advent_openings o WHERE o.calendar_id=c.id AND o.day=d.day AND o.user_id=auth.uid()) THEN d.title END,
 'message',CASE WHEN _host OR EXISTS(SELECT 1 FROM public.jg_advent_openings o WHERE o.calendar_id=c.id AND o.day=d.day AND o.user_id=auth.uid()) THEN d.message END) ORDER BY d.day) FROM public.jg_advent_doors d WHERE calendar_id=c.id));
END $$;
REVOKE EXECUTE ON FUNCTION public.jg_spaces(),public.jg_tree(uuid),public.jg_capsule_create(uuid,text,timestamptz),public.jg_capsule_add(uuid,text),public.jg_capsule_state(uuid),public.jg_advent_create(uuid,text,int),public.jg_advent_save(uuid,int,text,text),public.jg_advent_open(uuid,int),public.jg_advent_state(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.jg_spaces(),public.jg_tree(uuid),public.jg_capsule_create(uuid,text,timestamptz),public.jg_capsule_add(uuid,text),public.jg_capsule_state(uuid),public.jg_advent_create(uuid,text,int),public.jg_advent_save(uuid,int,text,text),public.jg_advent_open(uuid,int),public.jg_advent_state(uuid) TO authenticated;
