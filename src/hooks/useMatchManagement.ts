import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAchievements } from '@/hooks/useAchievements';

export const useMatchManagement = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { checkAchievements } = useAchievements();

  const updateMatchScore = useMutation({
    mutationFn: async ({
      matchId,
      score1,
      score2,
      status,
    }: {
      matchId: string;
      score1: number;
      score2: number;
      status: 'pending' | 'in_progress' | 'completed';
    }) => {
      const { error } = await supabase
        .from('matches')
        .update({ score1, score2, status })
        .eq('id', matchId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tournament-matches'] });
      toast({ title: 'Match updated successfully' });
    },
    onError: () => {
      toast({
        title: 'Failed to update match',
        variant: 'destructive',
      });
    },
  });

  const setMatchWinner = useMutation({
    mutationFn: async ({
      matchId,
      winnerId,
      score1,
      score2,
    }: {
      matchId: string;
      winnerId: string;
      score1: number;
      score2: number;
    }) => {
      const { data: match, error: matchError } = await supabase
        .from('matches')
        .select(`
          player1_id, 
          player2_id,
          tournament_id,
          tournaments!inner(name),
          player1:participants!player1_id(name, email),
          player2:participants!player2_id(name, email)
        `)
        .eq('id', matchId)
        .single();

      if (matchError) throw matchError;

      const { error } = await supabase
        .from('matches')
        .update({
          winner_id: winnerId,
          score1,
          score2,
          status: 'completed',
        })
        .eq('id', matchId);

      if (error) throw error;

      // Check achievements for both players
      if (match.player1_id) checkAchievements.mutate(match.player1_id);
      if (match.player2_id) checkAchievements.mutate(match.player2_id);

      // Send email notifications to both players
      const loserId = winnerId === match.player1_id ? match.player2_id : match.player1_id;
      const winner = winnerId === match.player1_id ? (match as any).player1 : (match as any).player2;
      const loser = loserId === match.player1_id ? (match as any).player1 : (match as any).player2;
      const tournamentName = (match as any).tournaments.name;

      // Send winner email
      if (winner?.email) {
        try {
          await supabase.functions.invoke("send-email-notification", {
            body: {
              type: "match_result",
              to: winner.email,
              data: {
                playerName: winner.name,
                tournamentName,
                matchResult: {
                  opponent: loser?.name || "Unknown",
                  score: `${score1} - ${score2}`,
                  result: "win",
                },
              },
            },
          });
        } catch (error) {
          console.error("Failed to send winner email:", error);
        }
      }

      // Send loser email
      if (loser?.email) {
        try {
          await supabase.functions.invoke("send-email-notification", {
            body: {
              type: "match_result",
              to: loser.email,
              data: {
                playerName: loser.name,
                tournamentName,
                matchResult: {
                  opponent: winner?.name || "Unknown",
                  score: `${score1} - ${score2}`,
                  result: "loss",
                },
              },
            },
          });
        } catch (error) {
          console.error("Failed to send loser email:", error);
        }
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tournament-matches'] });
      queryClient.invalidateQueries({ queryKey: ['leaderboard'] });
      toast({ title: 'Winner recorded successfully' });
    },
    onError: () => {
      toast({
        title: 'Failed to record winner',
        variant: 'destructive',
      });
    },
  });

  const startMatch = useMutation({
    mutationFn: async (matchId: string) => {
      const { error } = await supabase
        .from('matches')
        .update({ status: 'in_progress' })
        .eq('id', matchId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tournament-matches'] });
      toast({ title: 'Match started' });
    },
  });

  return {
    updateMatchScore,
    setMatchWinner,
    startMatch,
  };
};
