CREATE TABLE public.billing_entitlements (user_id uuid PRIMARY KEY, premium boolean NOT NULL DEFAULT false, expires_at timestamptz, verified_at timestamptz NOT NULL DEFAULT now(), valid_until timestamptz NOT NULL DEFAULT now(), management_url text);
GRANT SELECT ON public.billing_entitlements TO authenticated;
GRANT ALL ON public.billing_entitlements TO service_role;
REVOKE ALL ON public.billing_entitlements FROM anon;
REVOKE INSERT,UPDATE,DELETE ON public.billing_entitlements FROM authenticated;
ALTER TABLE public.billing_entitlements ENABLE ROW LEVEL SECURITY;
CREATE POLICY billing_read_own ON public.billing_entitlements FOR SELECT TO authenticated USING (user_id=(select auth.uid()));
CREATE FUNCTION public.billing_has_premium(_user uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT EXISTS(SELECT 1 FROM public.billing_entitlements WHERE user_id=_user AND premium AND valid_until>now() AND (expires_at IS NULL OR expires_at>now())) $$;
REVOKE ALL ON FUNCTION public.billing_has_premium(uuid) FROM public,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.billing_has_premium(uuid) TO service_role;
CREATE FUNCTION public.billing_limit_celebrations() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF TG_OP='UPDATE' AND NEW.owner_id IS DISTINCT FROM OLD.owner_id THEN RAISE EXCEPTION 'forbidden' USING ERRCODE='42501'; END IF;
 IF TG_OP='UPDATE' AND NEW.starts_at IS NOT DISTINCT FROM OLD.starts_at THEN RETURN NEW; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(NEW.owner_id::text,773));
 IF NEW.starts_at>=now() AND NOT public.billing_has_premium(NEW.owner_id) AND EXISTS(SELECT 1 FROM public.celebrations WHERE owner_id=NEW.owner_id AND starts_at>=now() AND id<>NEW.id) THEN
   IF TG_OP='UPDATE' AND OLD.starts_at>=now() THEN RETURN NEW; END IF;
   RAISE EXCEPTION 'billing_free_limit' USING ERRCODE='42501';
 END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.billing_limit_celebrations() FROM public,anon,authenticated;
CREATE TRIGGER billing_celebration_limit BEFORE INSERT OR UPDATE ON public.celebrations FOR EACH ROW EXECUTE FUNCTION public.billing_limit_celebrations();
CREATE FUNCTION public.billing_limit_designs() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE _owner uuid; _template text;
BEGIN
 IF NEW.published IS NULL THEN RETURN NEW; END IF;
 IF TG_OP='UPDATE' AND NEW.published IS NOT DISTINCT FROM OLD.published THEN RETURN NEW; END IF;
 _template:=coalesce(NEW.published->>'template','magic_envelope');
 IF _template IN ('magic_envelope','gift_box','golden_ticket','luxury') THEN RETURN NEW; END IF;
 IF TG_OP='UPDATE' AND _template=OLD.published->>'template' THEN RETURN NEW; END IF;
 SELECT owner_id INTO _owner FROM public.celebrations WHERE id=NEW.celebration_id;
 IF NOT public.billing_has_premium(_owner) THEN RAISE EXCEPTION 'billing_premium_required' USING ERRCODE='42501'; END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.billing_limit_designs() FROM public,anon,authenticated;
CREATE TRIGGER billing_design_limit BEFORE INSERT OR UPDATE ON public.celebration_invitations FOR EACH ROW EXECUTE FUNCTION public.billing_limit_designs();
CREATE OR REPLACE FUNCTION public.party_screens() RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'forbidden' USING ERRCODE='42501'; END IF;
 IF NOT public.billing_has_premium(auth.uid()) THEN RAISE EXCEPTION 'billing_premium_required' USING ERRCODE='42501'; END IF;
 RETURN (SELECT coalesce(jsonb_agg(jsonb_build_object('id',id,'name',name,'kind',kind,'status',status,'code',screen_code) ORDER BY created_at DESC),'[]'::jsonb) FROM (
 SELECT id,name,'wheel'::text kind,status,screen_code,created_at FROM public.pg_games WHERE owner_id=auth.uid() AND mode='wheel'
 UNION ALL SELECT id,name,'voting',status,screen_code,created_at FROM public.pg_games WHERE owner_id=auth.uid() AND mode='voting'
 UNION ALL SELECT id,name,'trivia',status,screen_code,created_at FROM public.tq_games WHERE owner_id=auth.uid()
 UNION ALL SELECT id,name,'bingo',status,screen_code,created_at FROM public.bg_games WHERE owner_id=auth.uid()
 UNION ALL SELECT id,name,'elephant',status,screen_code,created_at FROM public.we_games WHERE owner_id=auth.uid()) s);
END $$;
REVOKE ALL ON FUNCTION public.party_screens() FROM public,anon;
GRANT EXECUTE ON FUNCTION public.party_screens() TO authenticated,service_role;