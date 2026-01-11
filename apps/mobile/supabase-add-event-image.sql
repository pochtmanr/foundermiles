-- Add image_url column to events table
ALTER TABLE public.events
ADD COLUMN IF NOT EXISTS image_url TEXT;

-- Add comment for documentation
COMMENT ON COLUMN public.events.image_url IS 'URL of the event cover image stored in Supabase storage';

-- Create storage policy for the meetings bucket (if not already exists)
-- This allows authenticated users to upload images
INSERT INTO storage.buckets (id, name, public)
VALUES ('meetings', 'meetings', true)
ON CONFLICT (id) DO UPDATE SET public = true;

-- Allow authenticated users to upload to the meetings bucket
CREATE POLICY "Allow authenticated uploads" ON storage.objects
FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'meetings');

-- Allow public read access to the meetings bucket
CREATE POLICY "Allow public read access" ON storage.objects
FOR SELECT TO public
USING (bucket_id = 'meetings');

-- Allow users to update their own uploads
CREATE POLICY "Allow users to update own uploads" ON storage.objects
FOR UPDATE TO authenticated
USING (bucket_id = 'meetings' AND auth.uid()::text = (storage.foldername(name))[1]);

-- Allow users to delete their own uploads
CREATE POLICY "Allow users to delete own uploads" ON storage.objects
FOR DELETE TO authenticated
USING (bucket_id = 'meetings' AND auth.uid()::text = (storage.foldername(name))[1]);
