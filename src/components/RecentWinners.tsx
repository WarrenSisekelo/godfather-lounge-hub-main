import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Trophy, Medal, Award } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Skeleton } from '@/components/ui/skeleton';

export const RecentWinners = () => {
  const { data: winners, isLoading } = useQuery({
    queryKey: ['recent-winners'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('matches')
        .select(`
          id,
          tournament_id,
          tournaments!inner(name, date, status),
          winner:participants!matches_winner_id_fkey(name, nickname)
        `)
        .eq('tournaments.status', 'completed')
        .not('winner_id', 'is', null)
        .order('tournaments(date)', { ascending: false })
        .limit(3);

      if (error) throw error;
      
      // Get unique winners from final matches
      const uniqueWinners = data?.reduce((acc: any[], match: any) => {
        if (!acc.find(w => w.tournament_id === match.tournament_id)) {
          acc.push(match);
        }
        return acc;
      }, []);

      return uniqueWinners?.slice(0, 3) || [];
    },
  });

  const getMedalIcon = (index: number) => {
    switch (index) {
      case 0:
        return <Trophy className="h-6 w-6 text-primary" />;
      case 1:
        return <Medal className="h-6 w-6 text-muted-foreground" />;
      case 2:
        return <Award className="h-6 w-6 text-accent" />;
      default:
        return null;
    }
  };

  if (isLoading) {
    return (
      <Card className="animate-fade-in">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Trophy className="h-6 w-6 text-primary" />
            Recent Champions
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-16" />
          ))}
        </CardContent>
      </Card>
    );
  }

  if (!winners || winners.length === 0) {
    return null;
  }

  return (
    <Card className="animate-fade-in hover-lift">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Trophy className="h-6 w-6 text-primary" />
          Recent Champions
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {winners.map((match: any, index: number) => (
          <div
            key={match.id}
            className="flex items-center gap-4 p-4 rounded-lg bg-muted/30 hover:bg-muted/50 transition-colors"
          >
            <div className="flex-shrink-0">
              {getMedalIcon(index)}
            </div>
            <Avatar className="h-12 w-12">
              <AvatarFallback className="bg-primary text-primary-foreground">
                {match.winner?.name?.[0] || '?'}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <p className="font-semibold truncate">
                {match.winner?.nickname || match.winner?.name || 'Unknown Player'}
              </p>
              <p className="text-sm text-muted-foreground truncate">
                {match.tournaments?.name}
              </p>
            </div>
            <div className="text-right text-sm text-muted-foreground">
              {new Date(match.tournaments?.date).toLocaleDateString()}
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
};