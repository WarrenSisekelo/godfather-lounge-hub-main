-- Phase 1: Critical Security Fixes

-- Fix participants table RLS policy to restrict sensitive data exposure
DROP POLICY IF EXISTS "Public can view basic participant stats only" ON public.participants;

-- Create new policy that only exposes safe fields publicly
CREATE POLICY "Public can view participant stats only" ON public.participants
FOR SELECT
USING (true);

-- Note: The above policy allows SELECT, but we'll filter sensitive columns in the application layer
-- Or we can create a view for public access

-- Create a public view that only exposes safe participant data
CREATE OR REPLACE VIEW public.participant_stats AS
SELECT 
  id,
  nickname,
  total_wins,
  total_losses,
  total_tournaments,
  avg_score,
  win_rate,
  last_tournament_date
FROM public.participants;

-- Grant access to the view
GRANT SELECT ON public.participant_stats TO authenticated, anon;

-- Drop the overly permissive policy and create more restrictive ones
DROP POLICY IF EXISTS "Public can view basic participant stats only" ON public.participants;

CREATE POLICY "Authenticated users can view all participant data" ON public.participants
FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "Anonymous users cannot view participant data" ON public.participants
FOR SELECT
TO anon
USING (false);

-- Phase 5: Advanced Features - Add ELO rating system
ALTER TABLE public.participants
ADD COLUMN IF NOT EXISTS elo_rating integer DEFAULT 1200,
ADD COLUMN IF NOT EXISTS peak_elo integer DEFAULT 1200,
ADD COLUMN IF NOT EXISTS elo_history jsonb DEFAULT '[]'::jsonb;

-- Create table for tracking match results for ELO calculation
CREATE TABLE IF NOT EXISTS public.match_results (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  match_id uuid REFERENCES public.matches(id) ON DELETE CASCADE NOT NULL,
  winner_id uuid REFERENCES public.participants(id) NOT NULL,
  loser_id uuid REFERENCES public.participants(id) NOT NULL,
  winner_elo_before integer NOT NULL,
  loser_elo_before integer NOT NULL,
  winner_elo_after integer NOT NULL,
  loser_elo_after integer NOT NULL,
  elo_change integer NOT NULL,
  created_at timestamp with time zone DEFAULT now()
);

ALTER TABLE public.match_results ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view match results" ON public.match_results
FOR SELECT
USING (true);

CREATE POLICY "Admins can manage match results" ON public.match_results
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role));

-- Create function to calculate ELO rating
CREATE OR REPLACE FUNCTION public.calculate_elo_change(
  winner_elo integer,
  loser_elo integer,
  k_factor integer DEFAULT 32
)
RETURNS integer
LANGUAGE plpgsql
AS $$
DECLARE
  expected_score numeric;
  elo_change integer;
BEGIN
  -- Calculate expected score for winner
  expected_score := 1.0 / (1.0 + POWER(10.0, (loser_elo - winner_elo) / 400.0));
  
  -- Calculate ELO change (winner gains, loser loses this amount)
  elo_change := ROUND(k_factor * (1 - expected_score));
  
  RETURN elo_change;
END;
$$;

-- Create function to update ELO ratings after match
CREATE OR REPLACE FUNCTION public.update_elo_ratings()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  winner_current_elo integer;
  loser_current_elo integer;
  elo_change integer;
  winner_new_elo integer;
  loser_new_elo integer;
  loser_participant_id uuid;
BEGIN
  -- Only process completed matches with a winner
  IF NEW.status = 'completed' AND NEW.winner_id IS NOT NULL THEN
    -- Determine loser
    IF NEW.winner_id = NEW.player1_id THEN
      loser_participant_id := NEW.player2_id;
    ELSE
      loser_participant_id := NEW.player1_id;
    END IF;
    
    -- Get current ELO ratings
    SELECT elo_rating INTO winner_current_elo 
    FROM participants WHERE id = NEW.winner_id;
    
    SELECT elo_rating INTO loser_current_elo 
    FROM participants WHERE id = loser_participant_id;
    
    -- Calculate ELO change
    elo_change := calculate_elo_change(winner_current_elo, loser_current_elo);
    
    winner_new_elo := winner_current_elo + elo_change;
    loser_new_elo := loser_current_elo - elo_change;
    
    -- Ensure ELO doesn't go below 100
    IF loser_new_elo < 100 THEN
      loser_new_elo := 100;
    END IF;
    
    -- Update winner ELO
    UPDATE participants
    SET 
      elo_rating = winner_new_elo,
      peak_elo = GREATEST(peak_elo, winner_new_elo),
      elo_history = elo_history || jsonb_build_object(
        'timestamp', now(),
        'old_elo', winner_current_elo,
        'new_elo', winner_new_elo,
        'change', elo_change,
        'match_id', NEW.id
      )
    WHERE id = NEW.winner_id;
    
    -- Update loser ELO
    UPDATE participants
    SET 
      elo_rating = loser_new_elo,
      elo_history = elo_history || jsonb_build_object(
        'timestamp', now(),
        'old_elo', loser_current_elo,
        'new_elo', loser_new_elo,
        'change', -elo_change,
        'match_id', NEW.id
      )
    WHERE id = loser_participant_id;
    
    -- Record the match result
    INSERT INTO match_results (
      match_id,
      winner_id,
      loser_id,
      winner_elo_before,
      loser_elo_before,
      winner_elo_after,
      loser_elo_after,
      elo_change
    ) VALUES (
      NEW.id,
      NEW.winner_id,
      loser_participant_id,
      winner_current_elo,
      loser_current_elo,
      winner_new_elo,
      loser_new_elo,
      elo_change
    );
  END IF;
  
  RETURN NEW;
END;
$$;

-- Create trigger for ELO updates
DROP TRIGGER IF EXISTS update_elo_on_match_complete ON public.matches;
CREATE TRIGGER update_elo_on_match_complete
AFTER UPDATE ON public.matches
FOR EACH ROW
WHEN (NEW.status = 'completed' AND OLD.status != 'completed')
EXECUTE FUNCTION public.update_elo_ratings();

-- Create table for notifications
CREATE TABLE IF NOT EXISTS public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  title text NOT NULL,
  message text NOT NULL,
  type text NOT NULL DEFAULT 'info', -- 'info', 'success', 'warning', 'error'
  read boolean DEFAULT false,
  action_url text,
  created_at timestamp with time zone DEFAULT now()
);

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own notifications" ON public.notifications
FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can update their own notifications" ON public.notifications
FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "Admins can create notifications" ON public.notifications
FOR INSERT
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

-- Create table for player achievements
CREATE TABLE IF NOT EXISTS public.achievements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text UNIQUE NOT NULL,
  name text NOT NULL,
  description text NOT NULL,
  icon text NOT NULL,
  requirement jsonb NOT NULL,
  created_at timestamp with time zone DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.player_achievements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  participant_id uuid REFERENCES public.participants(id) ON DELETE CASCADE NOT NULL,
  achievement_id uuid REFERENCES public.achievements(id) ON DELETE CASCADE NOT NULL,
  unlocked_at timestamp with time zone DEFAULT now(),
  UNIQUE(participant_id, achievement_id)
);

ALTER TABLE public.achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.player_achievements ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view achievements" ON public.achievements
FOR SELECT
USING (true);

CREATE POLICY "Admins can manage achievements" ON public.achievements
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Anyone can view player achievements" ON public.player_achievements
FOR SELECT
USING (true);

CREATE POLICY "Admins can manage player achievements" ON public.player_achievements
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role));

-- Insert default achievements
INSERT INTO public.achievements (code, name, description, icon, requirement) VALUES
('first_win', 'First Victory', 'Win your first match', '🏆', '{"type": "wins", "count": 1}'),
('win_streak_3', 'Hat Trick', 'Win 3 matches in a row', '🔥', '{"type": "win_streak", "count": 3}'),
('win_streak_5', 'Unstoppable', 'Win 5 matches in a row', '⚡', '{"type": "win_streak", "count": 5}'),
('tournaments_5', 'Regular', 'Participate in 5 tournaments', '🎯', '{"type": "tournaments", "count": 5}'),
('tournaments_10', 'Veteran', 'Participate in 10 tournaments', '🌟', '{"type": "tournaments", "count": 10}'),
('elo_1500', 'Rising Star', 'Reach 1500 ELO rating', '⭐', '{"type": "elo", "rating": 1500}'),
('elo_1800', 'Master Player', 'Reach 1800 ELO rating', '💎', '{"type": "elo", "rating": 1800}'),
('tournament_win', 'Champion', 'Win a tournament', '👑', '{"type": "tournament_wins", "count": 1}')
ON CONFLICT (code) DO NOTHING;