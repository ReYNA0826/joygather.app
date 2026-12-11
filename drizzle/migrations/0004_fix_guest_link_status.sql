CREATE OR REPLACE FUNCTION public.guest_link_status(_celebration_id uuid)
RETURNS TABLE (guest_id uuid, active boolean, expires_at timestamptz)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
#variable_conflict use_column
BEGIN
  IF NOT public.is_celebration_host(_celebration_id, auth.uid()) THEN
    RAISE EXCEPTION 'not allowed' USING ERRCODE = '42501';
  END IF;
  RETURN QUERY
  SELECT g.id, t.id IS NOT NULL, t.expires_at
  FROM public.celebration_guests g
  LEFT JOIN LATERAL (
    SELECT tk.id, tk.expires_at FROM public.guest_invite_tokens tk
    WHERE tk.guest_id = g.id AND tk.revoked_at IS NULL AND tk.expires_at > now()
    ORDER BY tk.created_at DESC LIMIT 1
  ) t ON true
  WHERE g.celebration_id = _celebration_id;
END; $$;