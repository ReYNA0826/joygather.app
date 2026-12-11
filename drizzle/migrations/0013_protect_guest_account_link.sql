CREATE OR REPLACE FUNCTION public.protect_guest_user_link() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL THEN RETURN NEW; END IF;
  IF TG_OP = 'INSERT' THEN
    IF NEW.user_id IS NOT NULL AND NEW.user_id <> auth.uid() THEN NEW.user_id := NULL; END IF;
  ELSIF NEW.user_id IS DISTINCT FROM OLD.user_id THEN
    IF NOT ((NEW.user_id = auth.uid() AND OLD.user_id IS NULL) OR (NEW.user_id IS NULL AND OLD.user_id = auth.uid())) THEN
      NEW.user_id := OLD.user_id;
    END IF;
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS protect_guest_user_link ON public.celebration_guests;
CREATE TRIGGER protect_guest_user_link BEFORE INSERT OR UPDATE ON public.celebration_guests
FOR EACH ROW EXECUTE FUNCTION public.protect_guest_user_link();