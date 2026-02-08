import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Brain, Trophy, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface Prediction {
  name: string;
  confidence: number;
  reasoning: string;
}

interface AIPredictionsProps {
  tournamentId: string;
}

export const AIPredictions = ({ tournamentId }: AIPredictionsProps) => {
  const [predictions, setPredictions] = useState<Prediction[]>([]);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const fetchPredictions = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('predict-winner', {
        body: { tournamentId },
      });

      if (error) throw error;

      if (data?.predictions) {
        setPredictions(data.predictions);
      }
    } catch (error) {
      console.error('Error fetching predictions:', error);
      toast({
        title: 'Prediction Failed',
        description: 'Unable to generate AI predictions. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 70) return 'text-green-500';
    if (confidence >= 50) return 'text-yellow-500';
    return 'text-orange-500';
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Brain className="h-6 w-6 text-primary" />
            <CardTitle>AI Winner Predictions</CardTitle>
          </div>
          {predictions.length === 0 && (
            <Button onClick={fetchPredictions} disabled={loading}>
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Analyzing...
                </>
              ) : (
                <>
                  <Brain className="mr-2 h-4 w-4" />
                  Generate Predictions
                </>
              )}
            </Button>
          )}
        </div>
        <CardDescription>
          AI-powered analysis based on player statistics and historical performance
        </CardDescription>
      </CardHeader>
      <CardContent>
        {predictions.length > 0 ? (
          <div className="space-y-4">
            {predictions.map((prediction, index) => (
              <div
                key={index}
                className={`p-4 rounded-lg border-2 ${
                  index === 0
                    ? 'bg-primary/10 border-primary'
                    : 'bg-muted border-muted-foreground/20'
                }`}
              >
                <div className="flex items-start justify-between mb-2">
                  <div className="flex items-center gap-3">
                    {index === 0 && <Trophy className="h-5 w-5 text-primary" />}
                    <div>
                      <p className="font-bold text-lg">{prediction.name}</p>
                      <Badge variant={index === 0 ? 'default' : 'secondary'}>
                        {index === 0 ? 'Top Pick' : `#${index + 1} Contender`}
                      </Badge>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className={`text-3xl font-bold ${getConfidenceColor(prediction.confidence)}`}>
                      {prediction.confidence}%
                    </p>
                    <p className="text-xs text-muted-foreground">Confidence</p>
                  </div>
                </div>
                <p className="text-sm text-muted-foreground mt-2">{prediction.reasoning}</p>
              </div>
            ))}
            <Button
              onClick={fetchPredictions}
              disabled={loading}
              variant="outline"
              className="w-full"
            >
              Refresh Predictions
            </Button>
          </div>
        ) : (
          <div className="text-center py-8">
            <Brain className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-muted-foreground">
              Click "Generate Predictions" to see AI-powered winner analysis
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
