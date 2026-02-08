import { Card, CardContent } from '@/components/ui/card';
import { Calendar } from '@/components/ui/calendar';
import { Badge } from '@/components/ui/badge';
import { format } from 'date-fns';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { useNavigate } from 'react-router-dom';

interface Tournament {
  id: string;
  name: string;
  date: string;
  status: string;
  current_participants: number;
  max_participants: number;
}

interface CalendarViewProps {
  tournaments: Tournament[];
}

export const CalendarView = ({ tournaments }: CalendarViewProps) => {
  const navigate = useNavigate();
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date());

  // Get dates that have tournaments
  const tournamentDates = tournaments.map(t => new Date(t.date));

  // Get tournaments for selected date
  const selectedDateTournaments = tournaments.filter(
    t => selectedDate && format(new Date(t.date), 'yyyy-MM-dd') === format(selectedDate, 'yyyy-MM-dd')
  );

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

  return (
    <div className="grid md:grid-cols-2 gap-6 animate-fade-in">
      {/* Calendar */}
      <Card>
        <CardContent className="p-6">
          <Calendar
            mode="single"
            selected={selectedDate}
            onSelect={setSelectedDate}
            modifiers={{
              tournament: tournamentDates,
            }}
            modifiersStyles={{
              tournament: {
                fontWeight: 'bold',
                textDecoration: 'underline',
                color: 'hsl(var(--primary))',
              },
            }}
            className="rounded-md border"
          />
          <div className="mt-4 text-sm text-muted-foreground">
            <p className="flex items-center gap-2">
              <span className="inline-block w-3 h-3 rounded-full bg-primary"></span>
              Dates with tournaments are highlighted
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Selected Date Events */}
      <Card>
        <CardContent className="p-6">
          <h3 className="text-lg font-semibold mb-4">
            {selectedDate ? format(selectedDate, 'MMMM d, yyyy') : 'Select a date'}
          </h3>
          
          {selectedDateTournaments.length > 0 ? (
            <div className="space-y-4">
              {selectedDateTournaments.map((tournament) => (
                <div
                  key={tournament.id}
                  className="p-4 border border-border rounded-lg hover:bg-muted/50 transition-colors"
                >
                  <div className="flex items-start justify-between mb-2">
                    <h4 className="font-semibold">{tournament.name}</h4>
                    <Badge variant={getStatusColor(tournament.status)}>
                      {tournament.status}
                    </Badge>
                  </div>
                  <p className="text-sm text-muted-foreground mb-3">
                    {tournament.current_participants}/{tournament.max_participants} participants
                  </p>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => navigate(`/tournaments/${tournament.id}`)}
                    >
                      View Details
                    </Button>
                    {tournament.status === 'upcoming' && (
                      <Button
                        size="sm"
                        onClick={() => navigate(`/tournaments/${tournament.id}/register`)}
                      >
                        Register
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              <p>No tournaments scheduled for this date</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};