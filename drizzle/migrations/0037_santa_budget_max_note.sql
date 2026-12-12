-- Secret Santa: the maximum budget can be free text ("Sin límite", "Lo que quieras") instead of a number.
ALTER TABLE public.ss_groups ADD COLUMN budget_max_note text
  CHECK (budget_max_note IS NULL OR (char_length(budget_max_note) BETWEEN 1 AND 60 AND budget_max_note !~ '[\x00-\x1F\x7F]'));
GRANT UPDATE (budget_max_note) ON public.ss_groups TO authenticated;

CREATE OR REPLACE FUNCTION public.ss_group_by_code(_code text) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE g public.ss_groups;
BEGIN
  SELECT * INTO g FROM public.ss_groups WHERE join_code = _code;
  IF g.id IS NULL THEN RETURN NULL; END IF;
  RETURN jsonb_build_object('id', g.id, 'name', g.name, 'status', g.status, 'signup_deadline', g.signup_deadline,
    'exchange_at', g.exchange_at, 'timezone', g.timezone, 'budget_min', g.budget_min, 'budget_max', g.budget_max, 'currency', g.currency, 'budget_max_note', g.budget_max_note,
    'joined', auth.uid() IS NOT NULL AND public.is_ss_member(g.id, auth.uid()));
END; $$;

CREATE OR REPLACE FUNCTION public.ss_guest_view(_token text) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE p public.ss_participants; g public.ss_groups; r public.ss_participants;
BEGIN
  p := public.ss_guest_participant(_token);
  IF p.id IS NULL THEN RETURN NULL; END IF;
  SELECT * INTO g FROM public.ss_groups WHERE id = p.group_id;
  IF g.status = 'drawn' THEN
    SELECT rp.* INTO r FROM public.ss_assignments a JOIN public.ss_participants rp ON rp.id = a.receiver_id WHERE a.giver_id = p.id;
  END IF;
  RETURN jsonb_build_object(
    'group', jsonb_build_object('name', g.name, 'status', g.status, 'signup_deadline', g.signup_deadline, 'exchange_at', g.exchange_at,
      'timezone', g.timezone, 'budget_min', g.budget_min, 'budget_max', g.budget_max, 'currency', g.currency, 'budget_max_note', g.budget_max_note, 'join_code', g.join_code),
    'me', p.display_name,
    'names', (SELECT coalesce(jsonb_agg(x.display_name ORDER BY x.created_at), '[]'::jsonb) FROM public.ss_participants x WHERE x.group_id = g.id),
    'wishlist', public.ss_wish_json(p.id),
    'receiver', CASE WHEN r.id IS NULL THEN NULL ELSE jsonb_build_object('name', r.display_name, 'wishlist', public.ss_wish_json(r.id)) END);
END; $$;

CREATE OR REPLACE FUNCTION public.ss_group_notify() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$ BEGIN
  IF NEW.status='drawn' AND OLD.status='open' THEN PERFORM public.ss_notify(NEW.id, CASE WHEN EXISTS(SELECT 1 FROM public.notifications WHERE santa_group_id=NEW.id AND kind='santa_drawn') THEN 'santa_redrawn' ELSE 'santa_drawn' END);
  ELSIF NEW.status='drawn' AND (NEW.exchange_at IS DISTINCT FROM OLD.exchange_at OR NEW.budget_min IS DISTINCT FROM OLD.budget_min OR NEW.budget_max IS DISTINCT FROM OLD.budget_max OR NEW.budget_max_note IS DISTINCT FROM OLD.budget_max_note OR NEW.currency IS DISTINCT FROM OLD.currency) THEN PERFORM public.ss_notify(NEW.id,'santa_updated');
  END IF; RETURN NEW; END $$;
