-- Custom celebration type: when the host picks "other", they write their own name for it.
ALTER TABLE public.celebrations
  ADD COLUMN IF NOT EXISTS celebration_type_label text
  CHECK (celebration_type_label IS NULL OR char_length(btrim(celebration_type_label)) BETWEEN 1 AND 60);
