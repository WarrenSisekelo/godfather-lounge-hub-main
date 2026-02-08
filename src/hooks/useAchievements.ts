import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export const useAchievements = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const checkAchievements = useMutation({
    mutationFn: async (participantId: string) => {
      const { data, error } = await supabase.functions.invoke('check-achievements', {
        body: { participantId },
      });

      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['player-achievements'] });
      
      if (data.newlyUnlocked > 0) {
        toast({
          title: '🏆 Achievement Unlocked!',
          description: `You've earned ${data.newlyUnlocked} new achievement${data.newlyUnlocked > 1 ? 's' : ''}!`,
        });
      }
    },
    onError: (error) => {
      console.error('Achievement check failed:', error);
    },
  });

  return {
    checkAchievements,
  };
};
