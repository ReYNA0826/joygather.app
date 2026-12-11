-- Draft databases do not necessarily contain the owner's account.
INSERT INTO public.user_roles (user_id, role)
SELECT id, 'admin'::public.app_role
FROM auth.users
WHERE id = 'c40eb828-883b-46be-8107-dbd2a23689ae'
ON CONFLICT (user_id, role) DO NOTHING;

CREATE OR REPLACE FUNCTION public.admin_overview()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE _uid uuid := auth.uid();
BEGIN
  IF _uid IS NULL OR NOT public.has_role(_uid, 'admin') THEN
    RAISE EXCEPTION 'forbidden' USING ERRCODE = '42501';
  END IF;

  RETURN jsonb_build_object(
    'totals', jsonb_build_object(
      'accounts', (SELECT count(*) FROM public.profiles),
      'celebrations', (SELECT count(*) FROM public.celebrations),
      'guests', (SELECT count(*) FROM public.celebration_guests),
      'publishedInvitations', (SELECT count(*) FROM public.celebration_invitations WHERE published IS NOT NULL),
      'cards', (SELECT count(*) FROM public.magic_cards),
      'santaGroups', (SELECT count(*) FROM public.ss_groups),
      'elephantGames', (SELECT count(*) FROM public.we_games)
    ),
    'accounts', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'id', recent.id,
        'name', recent.display_name,
        'createdAt', recent.created_at,
        'roles', recent.roles
      ) ORDER BY recent.created_at DESC)
      FROM (
        SELECT p.id, p.display_name, p.created_at,
          COALESCE((SELECT jsonb_agg(r.role::text) FROM public.user_roles r WHERE r.user_id = p.id), '[]'::jsonb) AS roles
        FROM public.profiles p
        ORDER BY p.created_at DESC
        LIMIT 20
      ) recent
    ), '[]'::jsonb),
    'celebrations', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'id', recent.id,
        'title', recent.title,
        'startsAt', recent.starts_at,
        'createdAt', recent.created_at,
        'ownerName', recent.owner_name
      ) ORDER BY recent.created_at DESC)
      FROM (
        SELECT c.id, c.title, c.starts_at, c.created_at, p.display_name AS owner_name
        FROM public.celebrations c
        LEFT JOIN public.profiles p ON p.id = c.owner_id
        ORDER BY c.created_at DESC
        LIMIT 10
      ) recent
    ), '[]'::jsonb)
  );
END;
$$;

REVOKE ALL ON FUNCTION public.admin_overview() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_overview() TO authenticated, service_role;