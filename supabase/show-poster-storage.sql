BEGIN;

-- Public URL access is intentional for movie and theatre artwork.
-- No existing storage bucket or object is overwritten.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'show-posters',
    'show-posters',
    true,
    5242880,
    ARRAY['image/jpeg', 'image/png', 'image/webp']::TEXT[]
)
ON CONFLICT (id) DO NOTHING;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM storage.buckets
        WHERE id = 'show-posters' AND public = true
    ) THEN
        RAISE EXCEPTION 'Existing show-posters bucket is private. Review it in Storage.';
    END IF;
END;
$$;

DROP POLICY IF EXISTS "ACT ONE poster admin upload" ON storage.objects;
CREATE POLICY "ACT ONE poster admin upload"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
    bucket_id = 'show-posters'
    AND COALESCE(public.is_admin(), false)
    AND (storage.foldername(name))[1] = 'posters'
);

-- Restrictive bucket-specific policy prevents other broad upload policies
-- from inadvertently permitting customers to write to this bucket.
DROP POLICY IF EXISTS "ACT ONE poster upload protection" ON storage.objects;
CREATE POLICY "ACT ONE poster upload protection"
ON storage.objects AS RESTRICTIVE FOR INSERT TO anon, authenticated
WITH CHECK (
    bucket_id <> 'show-posters'
    OR (
        COALESCE(public.is_admin(), false)
        AND (storage.foldername(name))[1] = 'posters'
    )
);

DROP POLICY IF EXISTS "ACT ONE poster update protection" ON storage.objects;
CREATE POLICY "ACT ONE poster update protection"
ON storage.objects AS RESTRICTIVE FOR UPDATE TO anon, authenticated
USING (
    bucket_id <> 'show-posters' OR COALESCE(public.is_admin(), false)
)
WITH CHECK (
    bucket_id <> 'show-posters' OR COALESCE(public.is_admin(), false)
);

DROP POLICY IF EXISTS "ACT ONE poster delete protection" ON storage.objects;
CREATE POLICY "ACT ONE poster delete protection"
ON storage.objects AS RESTRICTIVE FOR DELETE TO anon, authenticated
USING (
    bucket_id <> 'show-posters' OR COALESCE(public.is_admin(), false)
);

COMMIT;
