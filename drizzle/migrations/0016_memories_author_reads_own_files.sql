CREATE POLICY memories_author_read ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'celebration-memories' AND (storage.foldername(name))[2] = (select auth.uid())::text);