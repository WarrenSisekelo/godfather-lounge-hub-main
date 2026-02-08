-- Enable realtime for live score updates
ALTER PUBLICATION supabase_realtime ADD TABLE public.matches;

-- Create storage bucket for tournament photos
INSERT INTO storage.buckets (id, name, public) 
VALUES ('tournament-photos', 'tournament-photos', true)
ON CONFLICT (id) DO NOTHING;

-- Storage policies for tournament photos
CREATE POLICY "Anyone can view tournament photos"
ON storage.objects FOR SELECT
USING (bucket_id = 'tournament-photos');

CREATE POLICY "Admins can upload tournament photos"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'tournament-photos' 
  AND has_role(auth.uid(), 'admin'::app_role)
);

CREATE POLICY "Admins can delete tournament photos"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'tournament-photos' 
  AND has_role(auth.uid(), 'admin'::app_role)
);

-- Create tournament_photos table to track uploads
CREATE TABLE IF NOT EXISTS public.tournament_photos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tournament_id uuid REFERENCES public.tournaments(id) ON DELETE CASCADE NOT NULL,
  photo_url text NOT NULL,
  caption text,
  uploaded_by uuid REFERENCES auth.users(id),
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.tournament_photos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view tournament photos"
ON public.tournament_photos FOR SELECT
USING (true);

CREATE POLICY "Admins can manage tournament photos"
ON public.tournament_photos FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role));

-- Add player statistics tracking
ALTER TABLE public.participants 
ADD COLUMN IF NOT EXISTS avg_score numeric DEFAULT 0,
ADD COLUMN IF NOT EXISTS win_rate numeric DEFAULT 0,
ADD COLUMN IF NOT EXISTS last_tournament_date date;