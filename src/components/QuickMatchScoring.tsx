import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { useMatchManagement } from '@/hooks/useMatchManagement';
import { Trophy, Play, Save, Check } from 'lucide-react';

interface Match {
  id: string;
  match_number: number;
  round: number;
  player1: any;
  player2: any;
  score1: number | null;
  score2: number | null;
  status: 'pending' | 'in_progress' | 'completed';
  winner_id: string | null;
}

interface QuickMatchScoringProps {
  match: Match;
}

const QuickMatchScoring = ({ match }: QuickMatchScoringProps) => {
  const { updateMatchScore, setMatchWinner, startMatch } = useMatchManagement();
  const [score1, setScore1] = useState(match.score1 || 0);
  const [score2, setScore2] = useState(match.score2 || 0);

  const handleStartMatch = () => {
    startMatch.mutate(match.id);
  };

  const handleQuickWin = (winnerId: string) => {
    const isPlayer1Winner = winnerId === match.player1?.id;
    setMatchWinner.mutate({
      matchId: match.id,
      winnerId,
      score1: isPlayer1Winner ? 5 : 0,
      score2: isPlayer1Winner ? 0 : 5,
    });
  };

  const handleSaveScore = () => {
    updateMatchScore.mutate({
      matchId: match.id,
      score1,
      score2,
      status: 'in_progress',
    });
  };

  const handleDeclareWinner = (winnerId: string) => {
    setMatchWinner.mutate({
      matchId: match.id,
      winnerId,
      score1,
      score2,
    });
  };

  if (match.status === 'completed') {
    return (
      <Card className="border-primary/20">
        <CardContent className="pt-6">
          <div className="flex items-center justify-between">
            <div className="flex-1 text-center">
              <p className="font-medium">{match.player1?.nickname || match.player1?.name}</p>
              <p className="text-3xl font-bold">{match.score1}</p>
            </div>
            <Trophy className="h-6 w-6 text-primary mx-4" />
            <div className="flex-1 text-center">
              <p className="font-medium">{match.player2?.nickname || match.player2?.name}</p>
              <p className="text-3xl font-bold">{match.score2}</p>
            </div>
          </div>
          <Badge variant="outline" className="w-full mt-4 justify-center">
            <Check className="h-4 w-4 mr-2" />
            Completed
          </Badge>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg flex items-center justify-between">
          <span>Round {match.round} - Match {match.match_number}</span>
          <Badge variant={match.status === 'in_progress' ? 'destructive' : 'secondary'}>
            {match.status === 'pending' ? 'Not Started' : 'In Progress'}
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Player 1 */}
        <div className="flex items-center gap-4">
          <div className="flex-1">
            <p className="font-medium mb-2">{match.player1?.nickname || match.player1?.name}</p>
            <Input
              type="number"
              min="0"
              max="5"
              value={score1}
              onChange={(e) => setScore1(parseInt(e.target.value) || 0)}
              className="text-center text-2xl font-bold"
            />
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => handleQuickWin(match.player1?.id)}
            className="whitespace-nowrap"
          >
            Quick Win
          </Button>
        </div>

        {/* VS Separator */}
        <div className="text-center text-muted-foreground font-semibold">VS</div>

        {/* Player 2 */}
        <div className="flex items-center gap-4">
          <div className="flex-1">
            <p className="font-medium mb-2">{match.player2?.nickname || match.player2?.name}</p>
            <Input
              type="number"
              min="0"
              max="5"
              value={score2}
              onChange={(e) => setScore2(parseInt(e.target.value) || 0)}
              className="text-center text-2xl font-bold"
            />
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => handleQuickWin(match.player2?.id)}
            className="whitespace-nowrap"
          >
            Quick Win
          </Button>
        </div>

        {/* Actions */}
        <div className="flex gap-2 pt-4">
          {match.status === 'pending' && (
            <Button onClick={handleStartMatch} variant="secondary" className="flex-1">
              <Play className="h-4 w-4 mr-2" />
              Start Match
            </Button>
          )}
          {match.status === 'in_progress' && (
            <>
              <Button onClick={handleSaveScore} variant="secondary" className="flex-1">
                <Save className="h-4 w-4 mr-2" />
                Save Score
              </Button>
              <Button
                onClick={() => handleDeclareWinner(score1 > score2 ? match.player1?.id : match.player2?.id)}
                variant="default"
                className="flex-1"
                disabled={score1 === score2}
              >
                <Trophy className="h-4 w-4 mr-2" />
                Declare Winner
              </Button>
            </>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default QuickMatchScoring;
