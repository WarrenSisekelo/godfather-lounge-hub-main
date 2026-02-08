-- PHASE 1: CRITICAL SECURITY FIXES

-- 1.1 Fix Participants Table RLS - Remove policy that exposes sensitive data
DROP POLICY IF EXISTS "Authenticated users can view all participant data" ON public.participants;

-- Create restricted policy using participant_stats view concept
CREATE POLICY "Authenticated users can view participant stats only"
ON public.participants FOR SELECT
TO authenticated
USING (
  auth.uid() = user_id OR 
  has_role(auth.uid(), 'admin'::app_role)
);

-- 1.2 Fix participant_stats view to remove SECURITY DEFINER and expose only safe fields
DROP VIEW IF EXISTS public.participant_stats CASCADE;

CREATE VIEW public.participant_stats AS
SELECT 
  p.id,
  p.nickname,
  p.total_wins,
  p.total_losses,
  p.total_tournaments,
  p.avg_score,
  p.win_rate,
  p.last_tournament_date,
  p.elo_rating,
  p.peak_elo
FROM public.participants p;

-- Grant access to the view
GRANT SELECT ON public.participant_stats TO anon, authenticated;

-- 1.3 Add policy for public to view participant stats through the view
CREATE POLICY "Public can view participant statistics"
ON public.participants FOR SELECT
TO anon
USING (false); -- Block direct access for anon users

-- 1.4 Fix contact messages - remove user viewing policy for privacy
DROP POLICY IF EXISTS "Users can view their own messages" ON public.contact_messages;

-- 1.5 Add admin policy for profiles (for support purposes)
CREATE POLICY "Admins can view all profiles"
ON public.profiles FOR SELECT
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role));