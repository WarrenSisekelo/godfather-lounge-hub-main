import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Trophy, Calendar, User, LogOut } from 'lucide-react';
import { format } from 'date-fns';
import { useToast } from '@/hooks/use-toast';
import ProfileEditor from '@/components/ProfileEditor';

interface Registration {
  id: string;
  waitlist: boolean;
  registered_at: string;
  tournament: {
    id: string;
    name: string;
    date: string;
    status: string;
  };
}

const UserDashboard = () => {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [profile, setProfile] = useState<any>(null);
  const [isLoadingData, setIsLoadingData] = useState(true);

  useEffect(() => {
    if (!loading && !user) {
      navigate('/auth');
    }
  }, [user, loading, navigate]);

  useEffect(() => {
    if (user) {
      loadUserData();
    }
  }, [user]);

  const loadUserData = async () => {
    if (!user) return;

    try {
      // Load profile
      const { data: profileData } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();

      setProfile(profileData);

      // Find participant by email
      const { data: participant } = await supabase
        .from('participants')
        .select('id')
        .eq('email', user.email)
        .maybeSingle();

      if (participant) {
        // Load tournament registrations
        const { data: regsData } = await supabase
          .from('tournament_registrations')
          .select(`
            id,
            waitlist,
            registered_at,
            tournament:tournaments(id, name, date, status)
          `)
          .eq('participant_id', participant.id)
          .order('registered_at', { ascending: false });

        setRegistrations(regsData || []);
      }
    } catch (error) {
      console.error('Error loading user data:', error);
    } finally {
      setIsLoadingData(false);
    }
  };

  const handleSignOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) {
      toast({
        title: 'Error',
        description: 'Failed to sign out',
        variant: 'destructive',
      });
    } else {
      toast({
        title: 'Signed Out',
        description: 'You have been signed out successfully',
      });
      navigate('/');
    }
  };

  if (loading || isLoadingData) {
    return (
      <div className="min-h-screen py-20 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-pulse mb-4">
            <Trophy className="h-16 w-16 mx-auto text-primary" />
          </div>
          <p className="text-lg text-muted-foreground">Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  const upcomingRegistrations = registrations.filter(
    (r) => r.tournament.status === 'upcoming' || r.tournament.status === 'active'
  );
  const pastRegistrations = registrations.filter((r) => r.tournament.status === 'completed');

  return (
    <div className="min-h-screen py-20">
      <div className="container mx-auto px-4 max-w-6xl">
        {/* Header */}
        <div className="flex justify-between items-start mb-8 fade-in">
          <div>
            <h1 className="text-4xl font-bold mb-2 bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">
              My Dashboard
            </h1>
            <p className="text-lg text-muted-foreground">Welcome back, {profile?.name || user?.email}!</p>
          </div>
          <Button onClick={handleSignOut} variant="outline" className="hover:scale-105 transition-transform">
            <LogOut className="mr-2 h-4 w-4" />
            Sign Out
          </Button>
        </div>

        {/* Profile Card */}
        <Card className="mb-8 card-hover slide-in">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="h-5 w-5" />
              Profile Information
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-muted-foreground">Name</p>
                <p className="font-medium">{profile?.name}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Email</p>
                <p className="font-medium">{user?.email}</p>
              </div>
              {profile?.phone && (
                <div>
                  <p className="text-sm text-muted-foreground">Phone</p>
                  <p className="font-medium">{profile.phone}</p>
                </div>
              )}
              {profile?.nickname && (
                <div>
                  <p className="text-sm text-muted-foreground">Nickname</p>
                  <p className="font-medium">{profile.nickname}</p>
                </div>
              )}
            </div>
            <ProfileEditor profile={profile} userId={user!.id} onSaved={loadUserData} />
          </CardContent>
        </Card>

        {/* Quick Actions */}
        <div className="grid md:grid-cols-3 gap-4 mb-8 fade-in">
          <Button 
            onClick={() => navigate('/tournaments')} 
            className="h-20 gradient-primary hover:scale-105 transition-transform"
          >
            <Trophy className="mr-2 h-5 w-5" />
            Browse Tournaments
          </Button>
          <Button 
            onClick={() => navigate('/tournaments/leaderboard')} 
            variant="outline" 
            className="h-20 hover:scale-105 transition-transform"
          >
            View Leaderboard
          </Button>
          <Button 
            onClick={() => navigate('/player/' + user?.id)} 
            variant="outline" 
            className="h-20 hover:scale-105 transition-transform"
          >
            <User className="mr-2 h-5 w-5" />
            My Stats
          </Button>
        </div>

        {/* Upcoming Tournaments */}
        <Card className="mb-8 card-hover">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              Upcoming Tournaments ({upcomingRegistrations.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {upcomingRegistrations.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-muted-foreground mb-4">
                  You haven't registered for any upcoming tournaments yet.
                </p>
                <Button onClick={() => navigate('/tournaments')}>
                  Browse Tournaments
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                {upcomingRegistrations.map((reg) => (
                  <div
                    key={reg.id}
                    className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors"
                  >
                    <div className="flex-1">
                      <h3 className="font-semibold mb-1">{reg.tournament.name}</h3>
                      <p className="text-sm text-muted-foreground">
                        {format(new Date(reg.tournament.date), 'PPP')} at 3:00 PM
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      {reg.waitlist && (
                        <Badge variant="secondary">Waitlist</Badge>
                      )}
                      <Badge variant={reg.tournament.status === 'active' ? 'destructive' : 'default'}>
                        {reg.tournament.status}
                      </Badge>
                      <Button
                        onClick={() => navigate(`/tournaments/${reg.tournament.id}`)}
                        variant="outline"
                        size="sm"
                      >
                        View Details
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Past Tournaments */}
        {pastRegistrations.length > 0 && (
          <Card className="card-hover">
            <CardHeader>
              <CardTitle>Tournament History ({pastRegistrations.length})</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {pastRegistrations.slice(0, 5).map((reg) => (
                  <div
                    key={reg.id}
                    className="flex items-center justify-between p-3 border rounded-lg"
                  >
                    <div>
                      <p className="font-medium">{reg.tournament.name}</p>
                      <p className="text-sm text-muted-foreground">
                        {format(new Date(reg.tournament.date), 'PPP')}
                      </p>
                    </div>
                    <Button
                      onClick={() => navigate(`/tournaments/${reg.tournament.id}`)}
                      variant="ghost"
                      size="sm"
                    >
                      View
                    </Button>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};

export default UserDashboard;
