DROP FUNCTION public.ai_refund_credit(uuid);
CREATE FUNCTION public.ai_refund_credit(_id uuid, _user uuid) RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path=public AS $$
  DELETE FROM public.ai_credit_uses WHERE id=_id AND user_id=_user AND used_at > now() - interval '15 minutes' $$;
REVOKE ALL ON FUNCTION public.ai_refund_credit(uuid,uuid) FROM public,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.ai_refund_credit(uuid,uuid) TO service_role;