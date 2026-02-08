import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useTournaments } from '@/hooks/useTournaments';
import { useTournamentBulkOperations } from '@/hooks/useTournamentBulkOperations';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Trophy, Users, Calendar, Settings, ArrowLeft, Shield, Database, Copy, BookOpen, MessageSquare, Image } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useQueryClient } from '@tanstack/react-query';
import TournamentBulkActions from '@/components/TournamentBulkActions';

const AdminDashboard = () => {
  const { isAdmin, loading } = useAuth();
  const { data: tournaments, isLoading } = useTournaments();
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [generatingData, setGeneratingData] = useState(false);
  const { cloneTournament } = useTournamentBulkOperations();
  const [selectedTournamentIds, setSelectedTournamentIds] = useState<string[]>([]);

  const handleGenerateDemoData = async (type: 'minimal' | 'comprehensive') => {
    setGeneratingData(true);
    try {
      const { error } = await supabase.functions.invoke('generate-demo-data', {
        body: { type }
      });

      if (error) throw error;

      toast({
        title: 'Demo data generated successfully',
        description: `${type === 'comprehensive' ? 'Comprehensive' : 'Minimal'} demo data has been created.`
      });

      queryClient.invalidateQueries({ queryKey: ['tournaments'] });
      queryClient.invalidateQueries({ queryKey: ['leaderboard'] });
    } catch (error) {
      console.error('Error generating demo data:', error);
      toast({
        title: 'Failed to generate demo data',
        description: error instanceof Error ? error.message : 'An error occurred',
        variant: 'destructive'
      });
    } finally {
      setGeneratingData(false);
    }
  };

  useEffect(() => {
    if (!loading && !isAdmin) {
      navigate('/');
    }
  }, [isAdmin, loading, navigate]);

  if (loading || !isAdmin) {
    return (
      <div className="min-h-screen py-20 flex items-center justify-center">
        <Skeleton className="h-64 w-96" />
      </div>
    );
  }

  const upcomingTournaments = tournaments?.filter((t) => t.status === 'upcoming') || [];
  const activeTournaments = tournaments?.filter((t) => t.status === 'active') || [];

  const handleCloneTournament = (tournamentId: string) => {
    cloneTournament.mutate(tournamentId);
  };

  return (
    <div className="min-h-screen py-20">
      <div className="container mx-auto px-4">
        <Button variant="ghost" onClick={() => navigate('/tournaments')} className="mb-6">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Tournaments
        </Button>

        <div className="flex items-center justify-between mb-12">
          <div>
            <h1 className="text-4xl font-bold mb-2">Admin Dashboard</h1>
            <p className="text-muted-foreground">Manage tournaments and view statistics</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => navigate('/admin/users')} variant="outline">
              <Shield className="mr-2 h-5 w-5" />
              Admins
            </Button>
            <Button onClick={() => navigate('/admin/bookings')} variant="outline">
              <BookOpen className="mr-2 h-5 w-5" />
              Bookings
            </Button>
            <Button onClick={() => navigate('/admin/messages')} variant="outline">
              <MessageSquare className="mr-2 h-5 w-5" />
              Messages
            </Button>
            <Button onClick={() => navigate('/admin/gallery')} variant="outline">
              <Image className="mr-2 h-5 w-5" />
              Gallery
            </Button>
            <Button onClick={() => navigate('/admin/tournaments/create')} className="gradient-primary">
              <Trophy className="mr-2 h-5 w-5" />
              Create Tournament
            </Button>
          </div>
        </div>

        {/* Demo Data Generation */}
        <Card className="mb-12">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Database className="h-5 w-5" />
              Demo Data Generation
            </CardTitle>
            <CardDescription>
              Quickly populate the system with demo data for testing and demonstration purposes
            </CardDescription>
          </CardHeader>
          <CardContent className="flex gap-4">
            <Button 
              onClick={() => handleGenerateDemoData('minimal')} 
              disabled={generatingData}
              variant="outline"
            >
              Generate Minimal Data
            </Button>
            <Button 
              onClick={() => handleGenerateDemoData('comprehensive')} 
              disabled={generatingData}
              className="gradient-primary"
            >
              Generate Comprehensive Data
            </Button>
          </CardContent>
        </Card>

        {/* Stats Cards */}
        <div className="grid md:grid-cols-3 gap-6 mb-12">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Tournaments</CardTitle>
              <Trophy className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{tournaments?.length || 0}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Active Tournaments</CardTitle>
              <Calendar className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{activeTournaments.length}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Upcoming</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{upcomingTournaments.length}</div>
            </CardContent>
          </Card>
        </div>

        {/* Quick Actions */}
        <div className="grid md:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Active Tournaments</CardTitle>
              <CardDescription>Tournaments currently in progress</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <TournamentBulkActions
                tournaments={activeTournaments}
                selectedIds={selectedTournamentIds}
                onSelectionChange={setSelectedTournamentIds}
              />
              {isLoading ? (
                <Skeleton className="h-20" />
              ) : activeTournaments.length === 0 ? (
                <p className="text-muted-foreground text-center py-4">No active tournaments</p>
              ) : (
                activeTournaments.map((tournament) => (
                  <div
                    key={tournament.id}
                    className="flex items-center justify-between p-4 bg-muted rounded-lg"
                  >
                    <div>
                      <p className="font-medium">{tournament.name}</p>
                      <p className="text-sm text-muted-foreground">
                        {tournament.current_participants} / {tournament.max_participants} players
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        onClick={() => navigate(`/admin/tournaments/${tournament.id}/manage`)}
                      >
                        <Settings className="h-4 w-4 mr-2" />
                        Manage
                      </Button>
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() => handleCloneTournament(tournament.id)}
                      >
                        <Copy className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Upcoming Tournaments</CardTitle>
              <CardDescription>Scheduled tournaments</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <TournamentBulkActions
                tournaments={upcomingTournaments}
                selectedIds={selectedTournamentIds}
                onSelectionChange={setSelectedTournamentIds}
              />
              {isLoading ? (
                <Skeleton className="h-20" />
              ) : upcomingTournaments.length === 0 ? (
                <p className="text-muted-foreground text-center py-4">No upcoming tournaments</p>
              ) : (
                upcomingTournaments.map((tournament) => (
                  <div
                    key={tournament.id}
                    className="flex items-center justify-between p-4 bg-muted rounded-lg"
                  >
                    <div>
                      <p className="font-medium">{tournament.name}</p>
                      <p className="text-sm text-muted-foreground">
                        {tournament.current_participants} / {tournament.max_participants} players
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        onClick={() => navigate(`/admin/tournaments/${tournament.id}/manage`)}
                      >
                        <Settings className="h-4 w-4 mr-2" />
                        Manage
                      </Button>
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() => handleCloneTournament(tournament.id)}
                      >
                        <Copy className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
