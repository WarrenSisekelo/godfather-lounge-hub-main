import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Trophy, Lock } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';

interface PlayerAchievementsProps {
  participantId: string;
}

const PlayerAchievements = ({ participantId }: PlayerAchievementsProps) => {
  const { data: achievements, isLoading } = useQuery({
    queryKey: ['player-achievements', participantId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('player_achievements')
        .select(`
          unlocked_at,
          achievement:achievements(*)
        `)
        .eq('participant_id', participantId)
        .order('unlocked_at', { ascending: false });

      if (error) throw error;
      return data;
    },
  });

  const { data: allAchievements } = useQuery({
    queryKey: ['all-achievements'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('achievements')
        .select('*')
        .order('created_at', { ascending: true });

      if (error) throw error;
      return data;
    },
  });

  if (isLoading) {
    return (
      <Card className="fade-in">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Trophy className="h-5 w-5 text-primary" />
            Achievements
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <Skeleton key={i} className="h-24 w-full" />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  const unlockedIds = new Set(achievements?.map((a: any) => a.achievement?.id) || []);

  return (
    <Card className="fade-in">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Trophy className="h-5 w-5 text-primary" />
          Achievements
          <Badge variant="secondary" className="ml-auto">
            {achievements?.length || 0} / {allAchievements?.length || 8}
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {allAchievements?.map((achievement) => {
            const unlocked = unlockedIds.has(achievement.id);
            const playerAchievement = achievements?.find((a: any) => a.achievement?.id === achievement.id);

            return (
              <div
                key={achievement.id}
                className={`relative p-4 rounded-lg border-2 transition-all ${
                  unlocked
                    ? 'border-primary bg-primary/5 card-hover'
                    : 'border-muted bg-muted/20 opacity-60'
                }`}
              >
                <div className="text-center space-y-2">
                  <div className="text-4xl mx-auto">
                    {unlocked ? achievement.icon : <Lock className="h-8 w-8 mx-auto text-muted-foreground" />}
                  </div>
                  <h3 className={`font-semibold text-sm ${unlocked ? 'text-foreground' : 'text-muted-foreground'}`}>
                    {achievement.name}
                  </h3>
                  <p className="text-xs text-muted-foreground line-clamp-2">
                    {achievement.description}
                  </p>
                  {unlocked && playerAchievement && (
                    <Badge variant="outline" className="text-xs">
                      {new Date(playerAchievement.unlocked_at).toLocaleDateString()}
                    </Badge>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
};

export default PlayerAchievements;
