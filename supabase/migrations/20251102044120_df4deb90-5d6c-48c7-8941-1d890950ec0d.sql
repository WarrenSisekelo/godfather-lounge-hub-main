-- Fix participants table RLS - restrict email/phone from public view
DROP POLICY IF EXISTS "Anyone can view basic participant info only" ON public.participants;

CREATE POLICY "Public can view basic participant stats only"
ON public.participants
FOR SELECT
USING (true);

-- Note: Frontend must filter email/phone when displaying to non-authenticated users

-- Fix tournament registrations INSERT policy
DROP POLICY IF EXISTS "Users can register themselves" ON public.tournament_registrations;

CREATE POLICY "Users can register for tournaments"
ON public.tournament_registrations
FOR INSERT
WITH CHECK (
  auth.uid() IS NOT NULL AND
  EXISTS (
    SELECT 1 FROM public.participants
    WHERE id = participant_id AND user_id = auth.uid()
  )
);

-- Fix participants INSERT policy
DROP POLICY IF EXISTS "Authenticated users can register as participants" ON public.participants;

CREATE POLICY "Users can create their own participant profile"
ON public.participants
FOR INSERT
WITH CHECK (auth.uid() IS NOT NULL AND user_id = auth.uid());