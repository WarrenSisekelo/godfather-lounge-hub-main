import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Users, Trophy, Calendar, TrendingUp } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Skeleton } from '@/components/ui/skeleton';

export const TournamentStats = () => {
  const { data: stats, isLoading } = useQuery({
    queryKey: ['tournament-stats'],
    queryFn: async () => {
      const { data: tournaments, error: tournamentsError } = await supabase
        .from('tournaments')
        .select('id, status, current_participants, max_participants');

      if (tournamentsError) throw tournamentsError;

      const { data: participants, error: participantsError } = await supabase
        .from('participants')
        .select('id');

      if (participantsError) throw participantsError;

      const { data: matches, error: matchesError } = await supabase
        .from('matches')
        .select('id, status')
        .eq('status', 'completed');

      if (matchesError) throw matchesError;

      const totalTournaments = tournaments?.length || 0;
      const activeTournaments = tournaments?.filter(t => t.status === 'active').length || 0;
      const upcomingTournaments = tournaments?.filter(t => t.status === 'upcoming').length || 0;
      const totalPlayers = participants?.length || 0;
      const totalMatches = matches?.length || 0;
      
      // Calculate average participants
      const avgParticipants = tournaments?.length 
        ? Math.round(tournaments.reduce((acc, t) => acc + (t.current_participants || 0), 0) / tournaments.length)
        : 0;

      return {
        totalTournaments,
        activeTournaments,
        upcomingTournaments,
        totalPlayers,
        totalMatches,
        avgParticipants,
      };
    },
  });

  if (isLoading) {
    return (
      <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {[1, 2, 3, 4].map((i) => (
          <Skeleton key={i} className="h-32" />
        ))}
      </div>
    );
  }

  const statCards = [
    {
      title: 'Total Tournaments',
      value: stats?.totalTournaments || 0,
      icon: Trophy,
      color: 'text-primary',
      bgColor: 'bg-primary/10',
    },
    {
      title: 'Active Players',
      value: stats?.totalPlayers || 0,
      icon: Users,
      color: 'text-accent',
      bgColor: 'bg-accent/10',
    },
    {
      title: 'Upcoming Events',
      value: stats?.upcomingTournaments || 0,
      icon: Calendar,
      color: 'text-secondary',
      bgColor: 'bg-secondary/10',
    },
    {
      title: 'Avg. Participants',
      value: stats?.avgParticipants || 0,
      icon: TrendingUp,
      color: 'text-primary',
      bgColor: 'bg-primary/10',
    },
  ];

  return (
    <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8 animate-fade-in">
      {statCards.map((stat) => (
        <Card key={stat.title} className="hover-lift hover:border-primary/50 transition-all">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              {stat.title}
            </CardTitle>
            <div className={`${stat.bgColor} p-2 rounded-lg`}>
              <stat.icon className={`h-5 w-5 ${stat.color}`} />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{stat.value}</div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
};