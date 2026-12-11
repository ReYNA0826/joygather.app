CREATE TABLE public.magic_cards (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), owner_id uuid NOT NULL, draft jsonb NOT NULL DEFAULT '{}'::jsonb, published jsonb, published_at timestamptz, updated_at timestamptz NOT NULL DEFAULT now());
REVOKE ALL ON public.magic_cards FROM anon, authenticated;
GRANT SELECT ON public.magic_cards TO authenticated; GRANT ALL ON public.magic_cards TO service_role;
ALTER TABLE public.magic_cards ENABLE ROW LEVEL SECURITY;
CREATE POLICY mc_owner_read ON public.magic_cards FOR SELECT TO authenticated USING (owner_id=auth.uid());
CREATE INDEX mc_owner_idx ON public.magic_cards(owner_id);
CREATE TABLE public.magic_card_links (card_id uuid PRIMARY KEY REFERENCES public.magic_cards(id) ON DELETE CASCADE, token_hash text NOT NULL UNIQUE, revoked_at timestamptz);
REVOKE ALL ON public.magic_card_links FROM anon, authenticated; GRANT ALL ON public.magic_card_links TO service_role;
ALTER TABLE public.magic_card_links ENABLE ROW LEVEL SECURITY;
CREATE FUNCTION public.mc_validate(_d jsonb,_owner uuid,_card uuid) RETURNS boolean LANGUAGE plpgsql IMMUTABLE SET search_path=public AS $$ BEGIN
RETURN jsonb_typeof(_d)='object' AND coalesce(_d->>'template','') IN ('envelope','gift','classic') AND coalesce(_d->>'tone','') IN ('emerald','burgundy','ivory') AND length(coalesce(_d->>'title','')) BETWEEN 1 AND 120 AND length(coalesce(_d->>'message','')) BETWEEN 1 AND 4000 AND length(coalesce(_d->>'recipient',''))<=100 AND length(coalesce(_d->>'sender',''))<=100 AND (coalesce(_d->>'mediaPath','')='' OR ((_d->>'mediaPath') LIKE _owner::text||'/'||_card::text||'/%' AND (_d->>'mediaPath') !~ '\.\.' AND coalesce(_d->>'mediaType','') IN ('image','video')));
END $$;
CREATE FUNCTION public.mc_save(_id uuid,_draft jsonb) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE cid uuid:=coalesce(_id,gen_random_uuid()); uid uuid:=auth.uid(); BEGIN
IF uid IS NULL THEN RAISE EXCEPTION 'forbidden'; END IF;
IF NOT coalesce(public.mc_validate(_draft,uid,cid),false) THEN RAISE EXCEPTION 'invalid'; END IF;
IF _id IS NULL THEN INSERT INTO public.magic_cards(id,owner_id,draft) VALUES(cid,uid,_draft); ELSE UPDATE public.magic_cards SET draft=_draft,updated_at=now() WHERE id=cid AND owner_id=uid; IF NOT FOUND THEN RAISE EXCEPTION 'forbidden'; END IF; END IF; RETURN cid;
END $$;
CREATE FUNCTION public.mc_publish(_id uuid) RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE c public.magic_cards; tok text; BEGIN
SELECT * INTO c FROM public.magic_cards WHERE id=_id AND owner_id=auth.uid() FOR UPDATE; IF NOT FOUND THEN RAISE EXCEPTION 'forbidden'; END IF;
IF NOT coalesce(public.mc_validate(c.draft,c.owner_id,c.id),false) THEN RAISE EXCEPTION 'invalid'; END IF;
UPDATE public.magic_cards SET published=draft,published_at=now(),updated_at=now() WHERE id=_id;
tok:=encode(extensions.gen_random_bytes(32),'hex');
INSERT INTO public.magic_card_links(card_id,token_hash,revoked_at) VALUES(_id,public.hash_invite_token(tok),NULL) ON CONFLICT(card_id) DO UPDATE SET token_hash=excluded.token_hash,revoked_at=NULL;
RETURN tok; END $$;
CREATE FUNCTION public.mc_read(_token text) RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT c.published FROM public.magic_card_links l JOIN public.magic_cards c ON c.id=l.card_id WHERE l.token_hash=public.hash_invite_token(_token) AND l.revoked_at IS NULL AND c.published IS NOT NULL AND length(_token)=64 $$;
CREATE FUNCTION public.mc_revoke(_id uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN IF NOT EXISTS(SELECT 1 FROM public.magic_cards WHERE id=_id AND owner_id=auth.uid()) THEN RAISE EXCEPTION 'forbidden'; END IF; UPDATE public.magic_card_links SET revoked_at=now() WHERE card_id=_id; END $$;
CREATE FUNCTION public.mc_delete(_id uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN DELETE FROM public.magic_cards WHERE id=_id AND owner_id=auth.uid(); IF NOT FOUND THEN RAISE EXCEPTION 'forbidden'; END IF; END $$;
REVOKE ALL ON FUNCTION public.mc_validate(jsonb,uuid,uuid),public.mc_save(uuid,jsonb),public.mc_publish(uuid),public.mc_read(text),public.mc_revoke(uuid),public.mc_delete(uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.mc_save(uuid,jsonb),public.mc_publish(uuid),public.mc_revoke(uuid),public.mc_delete(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.mc_read(text) TO anon,authenticated,service_role;
CREATE POLICY mc_media_owner ON storage.objects FOR ALL TO authenticated USING (bucket_id='magic-card-media' AND (storage.foldername(name))[1]=auth.uid()::text AND EXISTS(SELECT 1 FROM public.magic_cards c WHERE c.owner_id=auth.uid() AND c.id::text=(storage.foldername(name))[2])) WITH CHECK (bucket_id='magic-card-media' AND (storage.foldername(name))[1]=auth.uid()::text AND EXISTS(SELECT 1 FROM public.magic_cards c WHERE c.owner_id=auth.uid() AND c.id::text=(storage.foldername(name))[2]));