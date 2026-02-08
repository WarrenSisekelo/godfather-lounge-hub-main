import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Trophy, Activity } from 'lucide-react';

interface Match {
  id: string;
  round: number;
  match_number: number;
  status: string;
  score1: number | null;
  score2: number | null;
  player1: { name: string; nickname: string | null } | null;
  player2: { name: string; nickname: string | null } | null;
  winner_id: string | null;
}

interface LiveScoreTrackerProps {
  tournamentId: string;
}

const LiveScoreTracker = ({ tournamentId }: LiveScoreTrackerProps) => {
  const [liveMatches, setLiveMatches] = useState<Match[]>([]);

  useEffect(() => {
    // Initial fetch
    const fetchLiveMatches = async () => {
      const { data } = await supabase
        .from('matches')
        .select(`
          *,
          player1:participants!matches_player1_id_fkey(name, nickname),
          player2:participants!matches_player2_id_fkey(name, nickname)
        `)
        .eq('tournament_id', tournamentId)
        .eq('status', 'in_progress')
        .order('round', { ascending: true });

      if (data) setLiveMatches(data as unknown as Match[]);
    };

    fetchLiveMatches();

    // Subscribe to realtime updates
    const channel = supabase
      .channel('matches-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'matches',
          filter: `tournament_id=eq.${tournamentId}`,
        },
        () => {
          fetchLiveMatches();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [tournamentId]);

  if (liveMatches.length === 0) {
    return null;
  }

  return (
    <Card className="border-primary/50 shadow-lg">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-primary">
          <Activity className="h-5 w-5 animate-pulse" />
          Live Matches
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {liveMatches.map((match) => (
          <div key={match.id} className="bg-muted rounded-lg p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Round {match.round} - Match {match.match_number}</span>
              <Badge variant="destructive" className="animate-pulse">LIVE</Badge>
            </div>
            <div className="grid grid-cols-3 gap-2 items-center">
              <div className="text-right">
                <p className="font-medium">{match.player1?.nickname || match.player1?.name}</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold">
                  {match.score1 ?? 0} - {match.score2 ?? 0}
                </p>
              </div>
              <div className="text-left">
                <p className="font-medium">{match.player2?.nickname || match.player2?.name}</p>
              </div>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
};

export default LiveScoreTracker;
