CREATE TABLE public.photo_cleanup_jobs (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), owner_id uuid NOT NULL, bucket text NOT NULL CHECK(bucket IN ('celebration-memories','we-photos')), folder uuid NOT NULL, created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(bucket,folder));
GRANT SELECT ON public.photo_cleanup_jobs TO authenticated;
GRANT ALL ON public.photo_cleanup_jobs TO service_role;
REVOKE ALL ON public.photo_cleanup_jobs FROM anon;
REVOKE INSERT,UPDATE,DELETE ON public.photo_cleanup_jobs FROM authenticated;
ALTER TABLE public.photo_cleanup_jobs ENABLE ROW LEVEL SECURITY;
CREATE INDEX photo_cleanup_owner ON public.photo_cleanup_jobs(owner_id);
CREATE POLICY cleanup_read_own ON public.photo_cleanup_jobs FOR SELECT TO authenticated USING(owner_id=(SELECT auth.uid()));
CREATE FUNCTION public.enqueue_photo_cleanup() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN
 INSERT INTO public.photo_cleanup_jobs(owner_id,bucket,folder) VALUES(OLD.owner_id,CASE WHEN TG_TABLE_NAME='celebrations' THEN 'celebration-memories' ELSE 'we-photos' END,OLD.id) ON CONFLICT(bucket,folder) DO NOTHING;
 RETURN OLD;
END $$;
REVOKE ALL ON FUNCTION public.enqueue_photo_cleanup() FROM public,anon,authenticated;
CREATE TRIGGER celebration_photo_cleanup AFTER DELETE ON public.celebrations FOR EACH ROW EXECUTE FUNCTION public.enqueue_photo_cleanup();
CREATE TRIGGER elephant_photo_cleanup AFTER DELETE ON public.we_games FOR EACH ROW EXECUTE FUNCTION public.enqueue_photo_cleanup();