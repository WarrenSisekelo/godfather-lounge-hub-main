import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Calendar, Users, Trophy, AlertCircle } from 'lucide-react';
import { format } from 'date-fns';
import { useNavigate } from 'react-router-dom';
import { CountdownTimer } from '@/components/CountdownTimer';
import SocialShare from '@/components/SocialShare';

interface TournamentCardProps {
  tournament: {
    id: string;
    name: string;
    date: string;
    status: string;
    current_participants: number;
    max_participants: number;
  };
}

export const TournamentCard = ({ tournament }: TournamentCardProps) => {
  const navigate = useNavigate();

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'upcoming':
        return 'default';
      case 'active':
        return 'destructive';
      case 'completed':
        return 'secondary';
      default:
        return 'default';
    }
  };

  const spotsLeft = tournament.max_participants - tournament.current_participants;
  const isFillingSoon = spotsLeft <= 5 && spotsLeft > 0;
  const isFull = spotsLeft === 0;

  return (
    <Card className="card-hover overflow-hidden relative animate-fade-in border-border/50 bg-card/80 backdrop-blur-sm">
      {/* Animated gradient overlay */}
      <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-transparent to-secondary/10 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />
      
      {/* Status indicator bar */}
      <div className={`absolute top-0 left-0 right-0 h-1 ${
        tournament.status === 'upcoming' ? 'bg-primary' :
        tournament.status === 'active' ? 'bg-destructive animate-pulse-glow' :
        'bg-secondary'
      }`} />
      
      <CardHeader className="relative">
        <div className="flex justify-between items-start mb-2">
          <CardTitle className="text-2xl group-hover:text-gradient transition-all duration-300">
            {tournament.name}
          </CardTitle>
          <Badge 
            variant={getStatusColor(tournament.status)} 
            className="animate-slide-in"
          >
            {tournament.status}
          </Badge>
        </div>
        
        {/* Spots Remaining Badge */}
        {tournament.status === 'upcoming' && (
          <div className="flex gap-2 mb-2 animate-fade-in">
            {isFull ? (
              <Badge variant="secondary" className="flex items-center gap-1 bg-muted">
                <AlertCircle className="h-3 w-3" />
                Tournament Full
              </Badge>
            ) : isFillingSoon ? (
              <Badge variant="destructive" className="flex items-center gap-1 animate-pulse-glow">
                <AlertCircle className="h-3 w-3" />
                Only {spotsLeft} spots left!
              </Badge>
            ) : (
              <Badge variant="outline" className="flex items-center gap-1 border-primary/30">
                {spotsLeft} spots available
              </Badge>
            )}
          </div>
        )}

        <CardDescription className="flex items-center gap-2 text-base">
          <Calendar className="h-4 w-4" />
          {format(new Date(tournament.date), 'PPPP')} at 3:00 PM
        </CardDescription>

        {/* Countdown Timer for upcoming tournaments */}
        {tournament.status === 'upcoming' && (
          <div className="mt-3">
            <CountdownTimer targetDate={tournament.date} />
          </div>
        )}
      </CardHeader>

      <CardContent className="space-y-4 relative">
        {/* Quick Stats */}
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-muted/30 p-3 rounded-lg hover:bg-muted/50 transition-all duration-300 hover:scale-105 border border-border/50">
            <div className="flex items-center gap-2 text-muted-foreground mb-1">
              <Users className="h-4 w-4 text-primary" />
              <span className="text-xs font-medium">Players</span>
            </div>
            <div className="text-lg font-bold">
              {tournament.current_participants}<span className="text-muted-foreground">/{tournament.max_participants}</span>
            </div>
          </div>

          <div className="bg-muted/30 p-3 rounded-lg hover:bg-muted/50 transition-all duration-300 hover:scale-105 border border-primary/30">
            <div className="flex items-center gap-2 text-muted-foreground mb-1">
              <Trophy className="h-4 w-4 text-primary" />
              <span className="text-xs font-medium">Prize Pool</span>
            </div>
            <div className="text-lg font-bold text-gradient">R800</div>
          </div>
        </div>

        {/* Prize Breakdown */}
        <div className="text-xs text-muted-foreground border-t border-border pt-3">
          1st: R500 • 2nd: R200 • 3rd: R100
        </div>

        {/* Action Buttons */}
        <div className="space-y-2 pt-2">
          <div className="flex gap-2">
            <Button 
              onClick={() => navigate(`/tournaments/${tournament.id}`)}
              className="flex-1 hover-lift"
              variant="outline"
            >
              View Details
            </Button>
            {tournament.status === 'upcoming' && !isFull && (
              <Button 
                onClick={() => navigate(`/tournaments/${tournament.id}/register`)}
                className="flex-1 gradient-primary hover-lift"
              >
                Register Now
              </Button>
            )}
          </div>
          
          {/* Social Share */}
          <div className="pt-2 border-t border-border">
            <SocialShare 
              title={tournament.name}
              url={`${window.location.origin}/tournaments/${tournament.id}`}
            />
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
