import { useParams, useNavigate } from 'react-router-dom';
import { useTournament, useTournamentRegistrations } from '@/hooks/useTournaments';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Calendar, Users, Trophy } from 'lucide-react';
import { format } from 'date-fns';
import { AIPredictions } from '@/components/AIPredictions';
import LiveScoreTracker from '@/components/LiveScoreTracker';
import TournamentPhotoGallery from '@/components/TournamentPhotoGallery';
import SocialShare from '@/components/SocialShare';
import PromotionalBanner from '@/components/PromotionalBanner';

const TournamentDetails = () => {
  const { id } = useParams<{ id: string }>();
  const { data: tournament, isLoading } = useTournament(id!);
  const { data: registrations } = useTournamentRegistrations(id!);
  const { user } = useAuth();
  const navigate = useNavigate();

  if (isLoading) {
    return (
      <div className="min-h-screen py-20 flex items-center justify-center">
        <div className="text-center fade-in">
          <div className="animate-pulse mb-4">
            <Trophy className="h-16 w-16 mx-auto text-primary" />
          </div>
          <p className="text-lg text-muted-foreground">Loading tournament details...</p>
        </div>
      </div>
    );
  }

  const canRegister =
    tournament?.status === 'upcoming' &&
    tournament.current_participants < tournament.max_participants;

  return (
    <div className="min-h-screen py-20">
      <div className="container mx-auto px-4">
        <Button variant="ghost" onClick={() => navigate('/tournaments')} className="mb-6">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Tournaments
        </Button>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Main Info */}
          <div className="lg:col-span-2 space-y-6">
            <Card>
              <CardHeader>
                <div className="flex justify-between items-start">
                  <CardTitle className="text-4xl">{tournament?.name}</CardTitle>
                  <Badge variant={tournament?.status === 'active' ? 'destructive' : 'default'}>
                    {tournament?.status}
                  </Badge>
                </div>
                <CardDescription className="flex items-center gap-2 text-lg mt-4">
                  <Calendar className="h-5 w-5" />
                  {tournament?.date && format(new Date(tournament.date), 'PPPP')} at 3:00 PM
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-2 text-lg">
                  <Users className="h-5 w-5" />
                  <span>
                    {tournament?.current_participants} / {tournament?.max_participants} Players Registered
                  </span>
                </div>
                <div className="flex items-center gap-2 text-lg">
                  <Trophy className="h-5 w-5" />
                  <span>Single Elimination Format - {tournament?.total_rounds} Rounds</span>
                </div>

                {canRegister && (
                  <Button
                    onClick={() => navigate(`/tournaments/${id}/register`)}
                    size="lg"
                    className="w-full mt-4"
                  >
                    Register Now
                  </Button>
                )}

                {tournament?.status === 'active' && (
                  <Button
                    onClick={() => navigate(`/tournaments/${id}/bracket`)}
                    size="lg"
                    className="w-full mt-4"
                  >
                    View Live Bracket
                  </Button>
                )}
              </CardContent>
            </Card>

            {/* Registered Players */}
            <Card className="card-hover">
              <CardHeader>
                <CardTitle>Registered Players</CardTitle>
                <CardDescription>
                  {user ? 'View all registered competitors' : 'Sign in to see full player details'}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  {registrations
                    ?.filter((r) => !r.waitlist)
                    .map((reg) => (
                      <div key={reg.id} className="p-3 bg-muted rounded-lg hover:bg-muted/80 transition-colors">
                        <p className="font-medium">
                          {reg.participant.nickname || reg.participant.name}
                        </p>
                      </div>
                    ))}
                </div>
                {(!registrations || registrations.filter((r) => !r.waitlist).length === 0) && (
                  <p className="text-muted-foreground text-center py-4">
                    No players registered yet. Be the first!
                  </p>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Sidebar - Prizes & Rules */}
          <div className="space-y-6">
            {/* AI Predictions */}
            {tournament && tournament.current_participants >= 5 && (
              <AIPredictions tournamentId={id!} />
            )}

            <Card>
              <CardHeader>
                <CardTitle>Prize Pool</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="text-center p-4 bg-primary/10 rounded-lg">
                  <p className="text-4xl font-bold text-primary">R500</p>
                  <p className="text-sm text-muted-foreground">1st Place</p>
                </div>
                <div className="text-center p-4 bg-primary/10 rounded-lg">
                  <p className="text-3xl font-bold text-primary">R200</p>
                  <p className="text-sm text-muted-foreground">2nd Place</p>
                </div>
                <div className="text-center p-4 bg-primary/10 rounded-lg">
                  <p className="text-2xl font-bold text-primary">R100</p>
                  <p className="text-sm text-muted-foreground">3rd Place</p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Tournament Rules</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <p>• Registration closes at 2:30 PM</p>
                <p>• Tournament starts at 3:00 PM sharp</p>
                <p>• Standard 8-ball pool rules apply</p>
                <p>• Single elimination format</p>
                <p>• Best of 1 match per round</p>
                <p>• Maximum 32 participants</p>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Promotional Banner */}
        {tournament?.status === 'active' && (
          <div className="mt-8">
            <PromotionalBanner />
          </div>
        )}

        {/* Live Score Tracker */}
        {tournament?.status === 'active' && (
          <div className="mt-8">
            <LiveScoreTracker tournamentId={id!} />
          </div>
        )}

        {/* Photo Gallery */}
        <div className="mt-8">
          <TournamentPhotoGallery tournamentId={id!} />
        </div>

        {/* Social Share */}
        <div className="mt-8 flex justify-center">
          <SocialShare title={tournament?.name || 'Tournament'} />
        </div>
      </div>
    </div>
  );
};

export default TournamentDetails;
