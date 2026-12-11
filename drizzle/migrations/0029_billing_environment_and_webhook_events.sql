ALTER TABLE public.billing_entitlements ADD COLUMN environment text CHECK (environment IN ('production','sandbox'));
CREATE OR REPLACE FUNCTION public.billing_has_premium(_user uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT EXISTS(SELECT 1 FROM public.billing_entitlements WHERE user_id=_user AND premium AND environment='production' AND valid_until>now() AND (expires_at IS NULL OR expires_at>now())) $$;
REVOKE ALL ON FUNCTION public.billing_has_premium(uuid) FROM public,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.billing_has_premium(uuid) TO service_role;
CREATE TABLE public.billing_webhook_events (
  event_id text PRIMARY KEY CHECK (char_length(event_id) BETWEEN 1 AND 200),
  event_type text NOT NULL,
  environment text,
  app_user_id text,
  received_at timestamptz NOT NULL DEFAULT now(),
  processed_at timestamptz,
  outcome text
);
ALTER TABLE public.billing_webhook_events ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.billing_webhook_events FROM public, anon, authenticated;
GRANT ALL ON public.billing_webhook_events TO service_role;