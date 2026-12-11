-- Santa VIP control room: a private show for the firm's Christmas party, run by an admin host.
-- Everything here is owner-only AND admin-only. Nothing is readable by guests or other accounts:
-- the TV screen is a page the host opens with her own session on the computer that drives the TV.

-- What the TV is showing right now (one row per host). The TV polls it.
CREATE TABLE public.santa_vip_show (
  owner_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  scene jsonb NOT NULL DEFAULT '{"kind":"idle"}'::jsonb,
  revision bigint NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (octet_length(scene::text) <= 20000)
);

-- The night's program (segments, moments, scripts), imported from the private Santa VIP package.
CREATE TABLE public.santa_vip_content (
  owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  key text NOT NULL CHECK (key ~ '^[a-z0-9_-]{1,40}$'),
  data jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (owner_id, key),
  CHECK (octet_length(data::text) <= 1000000)
);

-- Private gift inventory: number -> gift. Revealed one at a time, only after the host authorizes.
CREATE TABLE public.santa_vip_gifts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  gift_number int NOT NULL CHECK (gift_number BETWEEN 1 AND 999),
  gift_name text NOT NULL CHECK (char_length(btrim(gift_name)) BETWEEN 1 AND 120),
  gift_description text CHECK (gift_description IS NULL OR char_length(gift_description) <= 300),
  revealed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (owner_id, gift_number)
);

ALTER TABLE public.santa_vip_show ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.santa_vip_content ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.santa_vip_gifts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.santa_vip_show, public.santa_vip_content, public.santa_vip_gifts FROM anon;

CREATE POLICY santa_vip_show_owner ON public.santa_vip_show FOR ALL TO authenticated
  USING (owner_id = auth.uid() AND public.has_role(auth.uid(), 'admin'))
  WITH CHECK (owner_id = auth.uid() AND public.has_role(auth.uid(), 'admin'));
CREATE POLICY santa_vip_content_owner ON public.santa_vip_content FOR ALL TO authenticated
  USING (owner_id = auth.uid() AND public.has_role(auth.uid(), 'admin'))
  WITH CHECK (owner_id = auth.uid() AND public.has_role(auth.uid(), 'admin'));
CREATE POLICY santa_vip_gifts_owner ON public.santa_vip_gifts FOR ALL TO authenticated
  USING (owner_id = auth.uid() AND public.has_role(auth.uid(), 'admin'))
  WITH CHECK (owner_id = auth.uid() AND public.has_role(auth.uid(), 'admin'));

-- Every change to the scene bumps the revision so the TV knows something new arrived
-- (even when the host shows the same moment twice, e.g. to replay a video).
CREATE FUNCTION public.santa_vip_show_touch() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  NEW.revision := coalesce(OLD.revision, 0) + 1;
  NEW.updated_at := now();
  RETURN NEW;
END $$;
CREATE TRIGGER santa_vip_show_touch BEFORE INSERT OR UPDATE ON public.santa_vip_show
  FOR EACH ROW EXECUTE FUNCTION public.santa_vip_show_touch();

-- Santa's videos (HeyGen MP4s): private bucket, files under <owner_id>/, admin only.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('santa-vip', 'santa-vip', false, 524288000, ARRAY['video/mp4', 'video/webm', 'video/quicktime'])
ON CONFLICT (id) DO NOTHING;

CREATE POLICY santa_vip_media_owner ON storage.objects FOR ALL TO authenticated
  USING (bucket_id = 'santa-vip' AND (storage.foldername(name))[1] = auth.uid()::text AND public.has_role(auth.uid(), 'admin'))
  WITH CHECK (bucket_id = 'santa-vip' AND (storage.foldername(name))[1] = auth.uid()::text AND public.has_role(auth.uid(), 'admin'));
