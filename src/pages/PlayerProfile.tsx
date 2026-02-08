import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Trophy, Target, TrendingUp, Calendar, Lock, BarChart3 } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import PlayerAchievements from '@/components/PlayerAchievements';

const PlayerProfile = () => {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();

  const { data: player, isLoading } = useQuery({
    queryKey: ['player', id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('participants')
        .select('*')
        .eq('id', id)
        .single();

      if (error) throw error;
      return data;
    },
  });

  const { data: matchHistory } = useQuery({
    queryKey: ['player-matches', id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('matches')
        .select(`
          *,
          tournament:tournaments(name, date),
          player1:participants!matches_player1_id_fkey(name, nickname),
          player2:participants!matches_player2_id_fkey(name, nickname)
        `)
        .or(`player1_id.eq.${id},player2_id.eq.${id}`)
        .eq('status', 'completed')
        .order('created_at', { ascending: false })
        .limit(10);

      if (error) throw error;
      return data;
    },
  });

  if (isLoading) {
    return (
      <div className="min-h-screen py-20">
        <div className="container mx-auto px-4 max-w-4xl">
          <div className="space-y-4 fade-in">
            <Skeleton className="h-64 w-full" />
            <Skeleton className="h-48 w-full" />
          </div>
        </div>
      </div>
    );
  }

  const winRate = player?.win_rate || 0;

  return (
    <div className="min-h-screen py-20">
      <div className="container mx-auto px-4 max-w-4xl">
        <div className="flex items-center justify-between mb-6">
          <Button variant="ghost" onClick={() => navigate('/tournaments/leaderboard')}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Leaderboard
          </Button>
          <Button onClick={() => navigate(`/player/${id}/stats`)}>
            <BarChart3 className="mr-2 h-4 w-4" />
            View Statistics
          </Button>
        </div>

        {/* Player Header */}
        <Card className="mb-8 card-hover fade-in">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-3xl bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">
                  {player?.nickname || player?.name}
                </CardTitle>
                {player?.nickname && <p className="text-muted-foreground mt-1">{player?.name}</p>}
                {!user && (
                  <div className="flex items-center gap-2 mt-2 text-sm text-muted-foreground">
                    <Lock className="h-4 w-4" />
                    <span>Contact details hidden - sign in to view</span>
                  </div>
                )}
              </div>
              {winRate >= 70 && (
                <Badge variant="default" className="text-lg py-2 px-4 pulse-glow">
                  <Trophy className="mr-2 h-5 w-5" />
                  Top Player
                </Badge>
              )}
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-4 gap-6">
              <div className="text-center">
                <Trophy className="h-8 w-8 mx-auto mb-2 text-primary" />
                <p className="text-3xl font-bold">{player?.total_wins || 0}</p>
                <p className="text-sm text-muted-foreground">Total Wins</p>
              </div>
              <div className="text-center">
                <Target className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
                <p className="text-3xl font-bold">{player?.total_losses || 0}</p>
                <p className="text-sm text-muted-foreground">Total Losses</p>
              </div>
              <div className="text-center">
                <TrendingUp className="h-8 w-8 mx-auto mb-2 text-primary" />
                <p className="text-3xl font-bold">{winRate.toFixed(0)}%</p>
                <p className="text-sm text-muted-foreground">Win Rate</p>
              </div>
              <div className="text-center">
                <Calendar className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
                <p className="text-3xl font-bold">{player?.total_tournaments || 0}</p>
                <p className="text-sm text-muted-foreground">Tournaments</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Achievements */}
        <PlayerAchievements participantId={id!} />

        {/* Match History */}
        <Card className="card-hover slide-in">
          <CardHeader>
            <CardTitle>Recent Match History</CardTitle>
          </CardHeader>
          <CardContent>
            {matchHistory && matchHistory.length > 0 ? (
              <div className="space-y-4">
                {matchHistory.map((match: any) => {
                  const isPlayer1 = match.player1_id === id;
                  const won = match.winner_id === id;
                  const opponent = isPlayer1 ? match.player2 : match.player1;
                  const playerScore = isPlayer1 ? match.score1 : match.score2;
                  const opponentScore = isPlayer1 ? match.score2 : match.score1;

                  return (
                    <div
                      key={match.id}
                      className={`p-4 rounded-lg border-2 ${
                        won ? 'border-primary bg-primary/5' : 'border-muted bg-muted'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <div>
                          <p className="font-medium">{match.tournament?.name}</p>
                          <p className="text-sm text-muted-foreground">
                            {new Date(match.tournament?.date).toLocaleDateString()}
                          </p>
                        </div>
                        <Badge variant={won ? 'default' : 'secondary'}>
                          {won ? 'WON' : 'LOST'}
                        </Badge>
                      </div>
                      <div className="flex items-center justify-between">
                        <p className="text-sm">vs {opponent?.nickname || opponent?.name}</p>
                        <p className="text-lg font-bold">
                          {playerScore} - {opponentScore}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-center text-muted-foreground py-8">No match history yet</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default PlayerProfile;
