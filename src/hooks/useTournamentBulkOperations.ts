import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export const useTournamentBulkOperations = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const bulkDelete = useMutation({
    mutationFn: async (tournamentIds: string[]) => {
      const { error } = await supabase
        .from('tournaments')
        .delete()
        .in('id', tournamentIds);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tournaments'] });
      toast({
        title: 'Tournaments deleted',
        description: 'Selected tournaments have been removed.',
      });
    },
    onError: (error) => {
      toast({
        title: 'Delete failed',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  const cloneTournament = useMutation({
    mutationFn: async (tournamentId: string) => {
      // Fetch original tournament
      const { data: original, error: fetchError } = await supabase
        .from('tournaments')
        .select('*')
        .eq('id', tournamentId)
        .single();

      if (fetchError) throw fetchError;

      // Create clone with new date
      const cloneData = {
        name: `${original.name} (Copy)`,
        date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // 1 week from now
        max_participants: original.max_participants,
        total_rounds: original.total_rounds,
        status: 'upcoming' as const,
        current_participants: 0,
      };

      const { data: clone, error: createError } = await supabase
        .from('tournaments')
        .insert([cloneData])
        .select()
        .single();

      if (createError) throw createError;
      return clone;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['tournaments'] });
      toast({
        title: 'Tournament cloned',
        description: `Created ${data.name}`,
      });
    },
    onError: (error) => {
      toast({
        title: 'Clone failed',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  const bulkEmailParticipants = useMutation({
    mutationFn: async ({ tournamentIds, subject, message }: { tournamentIds: string[], subject: string, message: string }) => {
      for (const tournamentId of tournamentIds) {
        const { data: registrations } = await supabase
          .from('tournament_registrations')
          .select('participant:participants(email, name)')
          .eq('tournament_id', tournamentId);

        if (registrations) {
          for (const reg of registrations) {
            await supabase.functions.invoke('send-email-notification', {
              body: {
                to: reg.participant.email,
                subject,
                message,
                type: 'custom',
              },
            });
          }
        }
      }
    },
    onSuccess: () => {
      toast({
        title: 'Emails sent',
        description: 'Bulk emails have been sent to participants.',
      });
    },
    onError: (error) => {
      toast({
        title: 'Email failed',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  return {
    bulkDelete,
    cloneTournament,
    bulkEmailParticipants,
  };
};
