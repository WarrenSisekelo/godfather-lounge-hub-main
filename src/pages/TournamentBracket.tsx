import { useParams, useNavigate } from 'react-router-dom';
import { useEffect } from 'react';
import { useTournament, useTournamentMatches } from '@/hooks/useTournaments';
import { supabase } from '@/integrations/supabase/client';
import { useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Trophy } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';

const TournamentBracket = () => {
  const { id } = useParams<{ id: string }>();
  const { data: tournament, isLoading: tournamentLoading } = useTournament(id!);
  const { data: matches, isLoading: matchesLoading } = useTournamentMatches(id!);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  // Set up real-time subscription for match updates
  useEffect(() => {
    if (!id) return;

    const channel = supabase
      .channel('tournament-matches-realtime')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'matches',
          filter: `tournament_id=eq.${id}`,
        },
        () => {
          queryClient.invalidateQueries({ queryKey: ['tournament-matches', id] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [id, queryClient]);

  if (tournamentLoading || matchesLoading) {
    return (
      <div className="min-h-screen py-20">
        <div className="container mx-auto px-4">
          <Skeleton className="h-12 w-64 mb-6" />
          <Skeleton className="h-96 w-full" />
        </div>
      </div>
    );
  }

  // Group matches by round
  const matchesByRound: Record<number, typeof matches> = {};
  matches?.forEach((match) => {
    if (!matchesByRound[match.round]) {
      matchesByRound[match.round] = [];
    }
    matchesByRound[match.round].push(match);
  });

  const rounds = Object.keys(matchesByRound)
    .map(Number)
    .sort((a, b) => a - b);

  const getRoundName = (round: number, totalRounds: number) => {
    const roundsFromEnd = totalRounds - round + 1;
    if (roundsFromEnd === 1) return 'Finals';
    if (roundsFromEnd === 2) return 'Semi-Finals';
    if (roundsFromEnd === 3) return 'Quarter-Finals';
    return `Round ${round}`;
  };

  return (
    <div className="min-h-screen py-20">
      <div className="container mx-auto px-4">
        <Button variant="ghost" onClick={() => navigate(`/tournaments/${id}`)} className="mb-6">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Tournament
        </Button>

        <div className="text-center mb-12">
          <div className="flex items-center justify-center gap-3 mb-4">
            <Trophy className="h-10 w-10 text-primary" />
            <h1 className="text-4xl font-bold">{tournament?.name} - Bracket</h1>
          </div>
          <Badge variant={tournament?.status === 'active' ? 'destructive' : 'default'}>
            {tournament?.status}
          </Badge>
        </div>

        {/* Bracket Display */}
        <div className="space-y-12">
          {rounds.map((round) => (
            <div key={round}>
              <h2 className="text-2xl font-bold mb-6 text-center">
                {getRoundName(round, tournament?.total_rounds || 5)}
              </h2>
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {matchesByRound[round]?.map((match) => (
                  <Card key={match.id} className="relative">
                    <CardHeader>
                      <CardTitle className="text-lg">Match {match.match_number}</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {/* Player 1 */}
                      <div
                        className={`flex items-center justify-between p-3 rounded-lg ${
                          match.winner_id === match.player1_id
                            ? 'bg-primary/20 border-2 border-primary'
                            : 'bg-muted'
                        }`}
                      >
                        <div className="flex-1">
                          <p className="font-medium">
                            {match.player1?.nickname || match.player1?.name || 'TBD'}
                          </p>
                        </div>
                        {match.status !== 'pending' && (
                          <div className="text-2xl font-bold ml-4">{match.score1 || 0}</div>
                        )}
                        {match.winner_id === match.player1_id && (
                          <Trophy className="h-5 w-5 text-primary ml-2" />
                        )}
                      </div>

                      {/* VS Divider */}
                      <div className="text-center text-muted-foreground font-semibold">VS</div>

                      {/* Player 2 */}
                      <div
                        className={`flex items-center justify-between p-3 rounded-lg ${
                          match.winner_id === match.player2_id
                            ? 'bg-primary/20 border-2 border-primary'
                            : 'bg-muted'
                        }`}
                      >
                        <div className="flex-1">
                          <p className="font-medium">
                            {match.player2?.nickname || match.player2?.name || 'TBD'}
                          </p>
                        </div>
                        {match.status !== 'pending' && (
                          <div className="text-2xl font-bold ml-4">{match.score2 || 0}</div>
                        )}
                        {match.winner_id === match.player2_id && (
                          <Trophy className="h-5 w-5 text-primary ml-2" />
                        )}
                      </div>

                      {/* Match Status */}
                      <div className="text-center">
                        <Badge
                          variant={
                            match.status === 'completed'
                              ? 'default'
                              : match.status === 'in_progress'
                              ? 'destructive'
                              : 'secondary'
                          }
                        >
                          {match.status}
                        </Badge>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          ))}
        </div>

        {(!matches || matches.length === 0) && (
          <div className="text-center py-12">
            <p className="text-xl text-muted-foreground">
              Bracket not yet generated. Check back soon!
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default TournamentBracket;
