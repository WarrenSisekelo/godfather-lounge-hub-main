import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Trophy, TrendingUp, Target, Calendar, Zap } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

const PlayerStatsDashboard = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const { data: player, isLoading } = useQuery({
    queryKey: ['player-stats', id],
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

  const { data: eloHistory } = useQuery({
    queryKey: ['player-elo-history', id],
    queryFn: async () => {
      if (!player?.elo_history) return [];
      const history = player.elo_history as any[];
      return history.map((entry: any, index: number) => ({
        match: index + 1,
        elo: entry.new_elo,
        date: new Date(entry.timestamp).toLocaleDateString(),
      }));
    },
    enabled: !!player,
  });

  const { data: matchStats } = useQuery({
    queryKey: ['player-match-stats', id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('matches')
        .select('*')
        .or(`player1_id.eq.${id},player2_id.eq.${id}`)
        .eq('status', 'completed');

      if (error) throw error;

      const wins = data.filter(m => m.winner_id === id).length;
      const losses = data.length - wins;

      return [
        { name: 'Wins', value: wins, color: 'hsl(var(--primary))' },
        { name: 'Losses', value: losses, color: 'hsl(var(--muted))' },
      ];
    },
  });

  const { data: recentPerformance } = useQuery({
    queryKey: ['player-recent-performance', id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('matches')
        .select(`
          *,
          tournament:tournaments(name, date)
        `)
        .or(`player1_id.eq.${id},player2_id.eq.${id}`)
        .eq('status', 'completed')
        .order('created_at', { ascending: false })
        .limit(10);

      if (error) throw error;

      return data.map((match: any) => ({
        tournament: match.tournament?.name,
        date: new Date(match.tournament?.date).toLocaleDateString(),
        won: match.winner_id === id,
      }));
    },
  });

  if (isLoading) {
    return (
      <div className="min-h-screen py-20">
        <div className="container mx-auto px-4">
          <Skeleton className="h-96 w-full" />
        </div>
      </div>
    );
  }

  const winStreak = recentPerformance?.reduce((streak, match, idx, arr) => {
    if (!match.won) return 0;
    if (idx === 0 || arr[idx - 1].won) return streak + 1;
    return 0;
  }, 0) || 0;

  return (
    <div className="min-h-screen py-20">
      <div className="container mx-auto px-4">
        <Button variant="ghost" onClick={() => navigate(`/player/${id}`)} className="mb-6">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Profile
        </Button>

        <div className="mb-12">
          <h1 className="text-4xl font-bold mb-2">
            Statistics Dashboard
          </h1>
          <p className="text-muted-foreground">
            {player?.nickname || player?.name}
          </p>
        </div>

        {/* Key Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card className="card-hover">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">ELO Rating</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{player?.elo_rating || 1200}</div>
              <p className="text-xs text-muted-foreground">
                Peak: {player?.peak_elo || 1200}
              </p>
            </CardContent>
          </Card>

          <Card className="card-hover">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Win Rate</CardTitle>
              <Target className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{(player?.win_rate || 0).toFixed(1)}%</div>
              <p className="text-xs text-muted-foreground">
                {player?.total_wins}W - {player?.total_losses}L
              </p>
            </CardContent>
          </Card>

          <Card className="card-hover">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Tournaments</CardTitle>
              <Trophy className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{player?.total_tournaments || 0}</div>
              <p className="text-xs text-muted-foreground">Total played</p>
            </CardContent>
          </Card>

          <Card className="card-hover">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Win Streak</CardTitle>
              <Zap className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{winStreak}</div>
              <p className="text-xs text-muted-foreground">Current streak</p>
            </CardContent>
          </Card>
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          {/* ELO History Chart */}
          <Card className="card-hover">
            <CardHeader>
              <CardTitle>ELO Rating History</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={eloHistory || []}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="match" />
                  <YAxis />
                  <Tooltip />
                  <Line type="monotone" dataKey="elo" stroke="hsl(var(--primary))" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Win/Loss Pie Chart */}
          <Card className="card-hover">
            <CardHeader>
              <CardTitle>Win/Loss Distribution</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={matchStats || []}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, value }) => `${name}: ${value}`}
                    outerRadius={100}
                    fill="hsl(var(--primary))"
                    dataKey="value"
                  >
                    {matchStats?.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>

        {/* Recent Performance */}
        <Card className="card-hover">
          <CardHeader>
            <CardTitle>Recent Performance</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {recentPerformance?.map((match, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between p-4 rounded-lg border"
                >
                  <div>
                    <p className="font-medium">{match.tournament}</p>
                    <p className="text-sm text-muted-foreground">{match.date}</p>
                  </div>
                  <Badge variant={match.won ? 'default' : 'secondary'}>
                    {match.won ? 'WIN' : 'LOSS'}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default PlayerStatsDashboard;
