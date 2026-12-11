-- Jolly voice: daily allowance of voice conversations, separate from the monthly Joy AI credits.
-- Each conversation lasts at most 3 minutes (enforced by the ElevenLabs agent), so
-- Free = 1 conversation a day (3 min) and Premium = 5 a day (15 min). Day resets at 00:00 UTC.
CREATE TABLE public.jolly_voice_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  started_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX jolly_voice_sessions_user_idx ON public.jolly_voice_sessions(user_id, started_at);
ALTER TABLE public.jolly_voice_sessions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.jolly_voice_sessions FROM anon, authenticated;
GRANT ALL ON public.jolly_voice_sessions TO service_role;

CREATE FUNCTION public.jolly_voice_take() RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE lim int; used int; _id uuid; day_start timestamptz := date_trunc('day', now() AT TIME ZONE 'UTC') AT TIME ZONE 'UTC'; BEGIN
  IF auth.uid() IS NULL OR coalesce((auth.jwt()->>'is_anonymous')::boolean,false) THEN RAISE EXCEPTION 'not_authenticated'; END IF;
  PERFORM pg_advisory_xact_lock(hashtext('jolly_voice:'||auth.uid()::text));
  lim := CASE WHEN public.billing_has_premium(auth.uid()) THEN 5 ELSE 1 END;
  SELECT count(*) INTO used FROM public.jolly_voice_sessions WHERE user_id=auth.uid() AND started_at >= day_start;
  IF used >= lim THEN
    RETURN jsonb_build_object('ok', false, 'limit', lim, 'used', used, 'resets_at', day_start + interval '1 day');
  END IF;
  INSERT INTO public.jolly_voice_sessions(user_id) VALUES (auth.uid()) RETURNING id INTO _id;
  RETURN jsonb_build_object('ok', true, 'id', _id, 'limit', lim, 'used', used + 1, 'resets_at', day_start + interval '1 day');
END $$;

-- Server only: give the conversation back when ElevenLabs could not start it.
CREATE FUNCTION public.jolly_voice_refund(_id uuid, _user uuid) RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path=public AS $$
  DELETE FROM public.jolly_voice_sessions WHERE id=_id AND user_id=_user AND started_at > now() - interval '5 minutes' $$;

REVOKE ALL ON FUNCTION public.jolly_voice_take() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.jolly_voice_take() TO authenticated;
REVOKE ALL ON FUNCTION public.jolly_voice_refund(uuid, uuid) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.jolly_voice_refund(uuid, uuid) TO service_role;

-- Account erasure also clears voice usage.
CREATE OR REPLACE FUNCTION public.account_erase_ai(_user uuid) RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path=public AS $$
  DELETE FROM public.ai_credit_uses WHERE user_id=_user;
  DELETE FROM public.jolly_voice_sessions WHERE user_id=_user $$;
REVOKE ALL ON FUNCTION public.account_erase_ai(uuid) FROM public,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.account_erase_ai(uuid) TO service_role;
