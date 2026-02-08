-- Create initial achievements if they don't exist
INSERT INTO achievements (code, name, description, icon, requirement) VALUES
('FIRST_WIN', 'First Victory', 'Win your first match', '🥇', '{"wins": 1}'::jsonb),
('FIVE_WINS', 'Winning Streak', 'Achieve 5 total wins', '🔥', '{"wins": 5}'::jsonb),
('TEN_WINS', 'Veteran Winner', 'Reach 10 total wins', '⭐', '{"wins": 10}'::jsonb),
('TOURNAMENT_CHAMPION', 'Tournament Champion', 'Win a tournament', '🏆', '{"tournaments": 1, "wins": 5}'::jsonb),
('RISING_STAR', 'Rising Star', 'Reach 1300 ELO rating', '🌟', '{"elo": 1300}'::jsonb),
('ELO_MASTER', 'ELO Master', 'Reach 1500 ELO rating', '👑', '{"elo": 1500}'::jsonb),
('VETERAN', 'Tournament Veteran', 'Participate in 10 tournaments', '🎖️', '{"tournaments": 10}'::jsonb),
('CONSISTENT_PLAYER', 'Consistent Player', 'Maintain 60% win rate with 10+ wins', '💪', '{"win_rate": 60, "min_wins": 10}'::jsonb)
ON CONFLICT (code) DO NOTHING;
