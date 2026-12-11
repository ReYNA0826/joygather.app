CREATE OR REPLACE FUNCTION public.ss_protect_group() RETURNS trigger
LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF current_user IN ('authenticated', 'anon') AND (
       NEW.status IS DISTINCT FROM OLD.status OR NEW.drawn_at IS DISTINCT FROM OLD.drawn_at
       OR NEW.owner_id IS DISTINCT FROM OLD.owner_id OR NEW.join_code IS DISTINCT FROM OLD.join_code) THEN
    RAISE EXCEPTION 'protected columns' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END; $$;
CREATE TRIGGER ss_groups_protect BEFORE UPDATE ON public.ss_groups FOR EACH ROW EXECUTE FUNCTION public.ss_protect_group();

REVOKE ALL ON public.ss_groups, public.ss_participants, public.ss_exclusions, public.ss_assignments, public.ss_wishlist_items, public.celebration_invitations FROM anon;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER ON public.ss_assignments FROM authenticated;
REVOKE INSERT, UPDATE, TRUNCATE, REFERENCES, TRIGGER ON public.ss_participants FROM authenticated;
REVOKE UPDATE, TRUNCATE, REFERENCES, TRIGGER ON public.ss_exclusions FROM authenticated;