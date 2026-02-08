import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useTournament, useTournamentMatches, useTournamentRegistrations } from '@/hooks/useTournaments';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { ArrowLeft, Trophy, Download } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import QRCodeGenerator from '@/components/QRCodeGenerator';
import QuickMatchScoring from '@/components/QuickMatchScoring';

const ManageTournament = () => {
  const { id } = useParams<{ id: string }>();
  const { isAdmin, loading: authLoading } = useAuth();
  const { data: tournament, isLoading: tournamentLoading } = useTournament(id!);
  const { data: matches, isLoading: matchesLoading } = useTournamentMatches(id!);
  const { data: registrations } = useTournamentRegistrations(id!);
  const { toast } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    if (!authLoading && !isAdmin) {
      navigate('/');
    }
  }, [isAdmin, authLoading, navigate]);

  const handleGenerateBracket = async () => {
    if (!registrations || registrations.length === 0) {
      toast({
        title: 'No registrations',
        description: 'Need at least 2 players to generate bracket',
        variant: 'destructive',
      });
      return;
    }

    try {
      const { error } = await supabase.functions.invoke('generate-bracket', {
        body: { tournamentId: id },
      });

      if (error) throw error;

      toast({ title: 'Bracket generated successfully!' });
    } catch (error) {
      console.error('Bracket generation error:', error);
      toast({
        title: 'Failed to generate bracket',
        variant: 'destructive',
      });
    }
  };

  const handleExport = async () => {
    try {
      const response = await supabase.functions.invoke('export-tournament', {
        body: { tournamentId: id, format: 'csv' },
      });

      if (response.error) throw response.error;

      // Create download
      const blob = new Blob([response.data], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${tournament?.name}-results.csv`;
      a.click();

      toast({ title: 'Export downloaded!' });
    } catch (error) {
      toast({
        title: 'Export failed',
        variant: 'destructive',
      });
    }
  };

  if (authLoading || tournamentLoading || matchesLoading) {
    return (
      <div className="min-h-screen py-20 flex items-center justify-center">
        <Skeleton className="h-64 w-96" />
      </div>
    );
  }

  if (!isAdmin) return null;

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

  return (
    <div className="min-h-screen py-20">
      <div className="container mx-auto px-4">
        <Button variant="ghost" onClick={() => navigate('/admin/dashboard')} className="mb-6">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Dashboard
        </Button>

        <div className="flex items-center justify-between mb-12">
          <div>
            <h1 className="text-4xl font-bold mb-2">Manage: {tournament?.name}</h1>
            <p className="text-muted-foreground">
              {registrations?.length || 0} registered players
            </p>
          </div>
          <div className="flex gap-2">
            <Button onClick={handleExport} variant="outline" size="lg">
              <Download className="mr-2 h-5 w-5" />
              Export CSV
            </Button>
            <Button onClick={handleGenerateBracket} size="lg" disabled={matches && matches.length > 0}>
              <Trophy className="mr-2 h-5 w-5" />
              {matches && matches.length > 0 ? 'Bracket Generated' : 'Generate Bracket'}
            </Button>
          </div>
        </div>

        {/* QR Code for Registration */}
        {tournament && (
          <div className="mb-8 max-w-sm">
            <QRCodeGenerator tournamentId={id!} tournamentName={tournament.name} />
          </div>
        )}

        {matches && matches.length > 0 ? (
          <div className="space-y-12">
            {rounds.map((round) => (
              <div key={round}>
                <h2 className="text-2xl font-bold mb-6">Round {round}</h2>
                <div className="grid md:grid-cols-2 gap-6">
                  {matchesByRound[round]?.map((match) => (
                    <QuickMatchScoring key={match.id} match={match} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <Card>
            <CardContent className="py-12 text-center">
              <Trophy className="h-16 w-16 mx-auto mb-4 text-muted-foreground" />
              <p className="text-xl text-muted-foreground">
                No bracket generated yet. Click "Generate Bracket" to start the tournament.
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};

export default ManageTournament;
