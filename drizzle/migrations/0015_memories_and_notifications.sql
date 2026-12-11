CREATE OR REPLACE FUNCTION public.is_celebration_participant(_cid uuid, _uid uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT _uid IS NOT NULL AND (public.is_celebration_host(_cid, _uid)
    OR EXISTS (SELECT 1 FROM public.celebration_guests WHERE celebration_id = _cid AND user_id = _uid))
$$;
REVOKE EXECUTE ON FUNCTION public.is_celebration_participant(uuid, uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.is_celebration_participant(uuid, uuid) TO authenticated, service_role;

CREATE TABLE public.celebration_memories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  celebration_id uuid NOT NULL REFERENCES public.celebrations(id) ON DELETE CASCADE,
  author_id uuid NOT NULL,
  photo_path text NOT NULL CHECK (char_length(photo_path) <= 300),
  caption text CHECK (char_length(caption) <= 300),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX celebration_memories_cid_idx ON public.celebration_memories(celebration_id, created_at DESC);
CREATE INDEX celebration_memories_author_idx ON public.celebration_memories(author_id);
GRANT SELECT, INSERT, DELETE ON public.celebration_memories TO authenticated;
GRANT ALL ON public.celebration_memories TO service_role;
ALTER TABLE public.celebration_memories ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Participants read memories" ON public.celebration_memories FOR SELECT TO authenticated
  USING (public.is_celebration_participant(celebration_id, (select auth.uid())));
CREATE POLICY "Participants add own memories" ON public.celebration_memories FOR INSERT TO authenticated
  WITH CHECK (author_id = (select auth.uid()) AND public.is_celebration_participant(celebration_id, (select auth.uid()))
    AND split_part(photo_path, '/', 1) = celebration_id::text AND split_part(photo_path, '/', 2) = author_id::text);
CREATE POLICY "Author or host deletes memory" ON public.celebration_memories FOR DELETE TO authenticated
  USING (author_id = (select auth.uid()) OR public.is_celebration_host(celebration_id, (select auth.uid())));

CREATE TABLE public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  kind text NOT NULL CHECK (kind IN ('rsvp','memory','celebration_updated')),
  celebration_id uuid REFERENCES public.celebrations(id) ON DELETE CASCADE,
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX notifications_user_idx ON public.notifications(user_id, created_at DESC);
CREATE INDEX notifications_cid_idx ON public.notifications(celebration_id);
GRANT SELECT, UPDATE, DELETE ON public.notifications TO authenticated;
GRANT ALL ON public.notifications TO service_role;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own notifications" ON public.notifications FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY "Users mark own notifications" ON public.notifications FOR UPDATE TO authenticated USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Users delete own notifications" ON public.notifications FOR DELETE TO authenticated USING (user_id = (select auth.uid()));

-- Users may only change read_at.
CREATE OR REPLACE FUNCTION public.notifications_only_read_at() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  NEW.id := OLD.id; NEW.user_id := OLD.user_id; NEW.kind := OLD.kind; NEW.celebration_id := OLD.celebration_id;
  NEW.data := OLD.data; NEW.created_at := OLD.created_at; RETURN NEW;
END $$;
CREATE TRIGGER notifications_protect BEFORE UPDATE ON public.notifications FOR EACH ROW EXECUTE FUNCTION public.notifications_only_read_at();

CREATE OR REPLACE FUNCTION public.notify_rsvp() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _g record;
BEGIN
  IF NEW.status = 'pending' OR (TG_OP = 'UPDATE' AND OLD.status = NEW.status) THEN RETURN NEW; END IF;
  SELECT g.name, g.celebration_id, c.title INTO _g FROM public.celebration_guests g JOIN public.celebrations c ON c.id = g.celebration_id WHERE g.id = NEW.guest_id;
  IF _g IS NULL THEN RETURN NEW; END IF;
  INSERT INTO public.notifications(user_id, kind, celebration_id, data)
  SELECT m.user_id, 'rsvp', _g.celebration_id, jsonb_build_object('guest', _g.name, 'status', NEW.status, 'title', _g.title)
  FROM public.celebration_members m WHERE m.celebration_id = _g.celebration_id;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.notify_rsvp() FROM public, anon, authenticated;
CREATE TRIGGER invitation_responses_notify AFTER INSERT OR UPDATE OF status ON public.invitation_responses FOR EACH ROW EXECUTE FUNCTION public.notify_rsvp();

CREATE OR REPLACE FUNCTION public.notify_celebration_change() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.starts_at IS NOT DISTINCT FROM OLD.starts_at AND NEW.location_text IS NOT DISTINCT FROM OLD.location_text
     AND NEW.location_url IS NOT DISTINCT FROM OLD.location_url THEN RETURN NEW; END IF;
  INSERT INTO public.notifications(user_id, kind, celebration_id, data)
  SELECT DISTINCT g.user_id, 'celebration_updated', NEW.id, jsonb_build_object('title', NEW.title)
  FROM public.celebration_guests g WHERE g.celebration_id = NEW.id AND g.user_id IS NOT NULL
    AND NOT public.is_celebration_host(NEW.id, g.user_id);
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.notify_celebration_change() FROM public, anon, authenticated;
CREATE TRIGGER celebrations_notify_change AFTER UPDATE ON public.celebrations FOR EACH ROW EXECUTE FUNCTION public.notify_celebration_change();

CREATE OR REPLACE FUNCTION public.notify_memory() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _title text; _author text;
BEGIN
  SELECT title INTO _title FROM public.celebrations WHERE id = NEW.celebration_id;
  SELECT display_name INTO _author FROM public.profiles WHERE id = NEW.author_id;
  INSERT INTO public.notifications(user_id, kind, celebration_id, data)
  SELECT u, 'memory', NEW.celebration_id, jsonb_build_object('title', _title, 'author', _author)
  FROM (SELECT user_id u FROM public.celebration_members WHERE celebration_id = NEW.celebration_id
        UNION SELECT user_id FROM public.celebration_guests WHERE celebration_id = NEW.celebration_id AND user_id IS NOT NULL) p
  WHERE u <> NEW.author_id;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.notify_memory() FROM public, anon, authenticated;
CREATE TRIGGER celebration_memories_notify AFTER INSERT ON public.celebration_memories FOR EACH ROW EXECUTE FUNCTION public.notify_memory();

CREATE OR REPLACE FUNCTION public.my_memory_albums() RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'title', c.title, 'starts_at', c.starts_at, 'timezone', c.timezone,
    'is_host', public.is_celebration_host(c.id, auth.uid()),
    'count', (SELECT count(*) FROM public.celebration_memories m WHERE m.celebration_id = c.id)) ORDER BY c.starts_at DESC), '[]'::jsonb)
  FROM public.celebrations c WHERE public.is_celebration_participant(c.id, auth.uid());
$$;

CREATE OR REPLACE FUNCTION public.memory_album(_cid uuid) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE _uid uuid := auth.uid(); _c record;
BEGIN
  IF NOT public.is_celebration_participant(_cid, _uid) THEN RETURN NULL; END IF;
  SELECT id, title, starts_at, timezone INTO _c FROM public.celebrations WHERE id = _cid;
  RETURN jsonb_build_object('id', _c.id, 'title', _c.title, 'starts_at', _c.starts_at, 'timezone', _c.timezone,
    'is_host', public.is_celebration_host(_cid, _uid),
    'items', coalesce((SELECT jsonb_agg(jsonb_build_object('id', m.id, 'photo_path', m.photo_path, 'caption', m.caption,
       'created_at', m.created_at, 'author', p.display_name, 'mine', m.author_id = _uid) ORDER BY m.created_at DESC)
     FROM public.celebration_memories m LEFT JOIN public.profiles p ON p.id = m.author_id WHERE m.celebration_id = _cid), '[]'::jsonb));
END $$;
REVOKE EXECUTE ON FUNCTION public.my_memory_albums(), public.memory_album(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.my_memory_albums(), public.memory_album(uuid) TO authenticated, service_role;

CREATE POLICY memories_read ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'celebration-memories' AND public.is_celebration_participant(((storage.foldername(name))[1])::uuid, (select auth.uid())));
CREATE POLICY memories_upload ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'celebration-memories' AND (storage.foldername(name))[2] = (select auth.uid())::text
    AND public.is_celebration_participant(((storage.foldername(name))[1])::uuid, (select auth.uid())));
CREATE POLICY memories_delete ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'celebration-memories' AND ((storage.foldername(name))[2] = (select auth.uid())::text
    OR public.is_celebration_host(((storage.foldername(name))[1])::uuid, (select auth.uid()))));