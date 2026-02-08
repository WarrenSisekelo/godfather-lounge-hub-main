import { useLeaderboard } from '@/hooks/useTournaments';
import { useAuth } from '@/hooks/useAuth';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Trophy, Medal, ArrowLeft, Lock } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const Leaderboard = () => {
  const { data: players, isLoading } = useLeaderboard();
  const { user } = useAuth();
  const navigate = useNavigate();

  const getMedalIcon = (position: number) => {
    if (position === 1) return <Trophy className="h-6 w-6 text-yellow-500" />;
    if (position === 2) return <Medal className="h-6 w-6 text-gray-400" />;
    if (position === 3) return <Medal className="h-6 w-6 text-amber-600" />;
    return <span className="text-2xl font-bold text-muted-foreground">#{position}</span>;
  };

  return (
    <div className="min-h-screen py-20">
      <div className="container mx-auto px-4 max-w-4xl">
        <Button variant="ghost" onClick={() => navigate('/tournaments')} className="mb-6">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Tournaments
        </Button>

        <div className="text-center mb-12 fade-in">
          <Trophy className="h-16 w-16 text-primary mx-auto mb-4 pulse-glow" />
          <h1 className="text-5xl font-bold mb-4 bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">
            Top 10 Leaderboard
          </h1>
          <p className="text-xl text-muted-foreground">
            Our most skilled players ranked by total wins
          </p>
          {!user && (
            <div className="flex items-center justify-center gap-2 mt-4 text-sm text-muted-foreground">
              <Lock className="h-4 w-4" />
              <span>Sign in to view player contact details</span>
            </div>
          )}
        </div>

        <Card className="card-hover">
          <CardHeader>
            <CardTitle className="text-2xl">Rankings</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="text-center py-8 fade-in">
                <div className="animate-pulse mb-4">
                  <Trophy className="h-12 w-12 mx-auto text-primary" />
                </div>
                <p className="text-muted-foreground">Loading leaderboard...</p>
              </div>
            ) : (
              <div className="space-y-4">
                {players?.map((player, index) => (
                  <div
                    key={player.id}
                    className={`flex items-center gap-4 p-4 rounded-lg transition-all cursor-pointer hover:scale-[1.02] hover-lift ${
                      index < 3 ? 'bg-primary/10 border-2 border-primary/20' : 'bg-muted'
                    }`}
                    onClick={() => navigate(`/player/${player.id}`)}
                  >
                    <div className="w-12 flex justify-center">{getMedalIcon(index + 1)}</div>
                    <div className="flex-1">
                      <p className="font-bold text-lg">
                        {player.nickname || player.name}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {player.total_tournaments} tournaments played
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-2xl font-bold text-primary">{player.total_wins}</p>
                      <p className="text-sm text-muted-foreground">wins</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xl font-semibold">{player.total_losses}</p>
                      <p className="text-sm text-muted-foreground">losses</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xl font-semibold">
                        {player.total_wins + player.total_losses > 0
                          ? (
                              (player.total_wins / (player.total_wins + player.total_losses)) *
                              100
                            ).toFixed(0)
                          : 0}
                        %
                      </p>
                      <p className="text-sm text-muted-foreground">win rate</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Leaderboard;
