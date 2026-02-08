import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Trophy, Zap } from "lucide-react";

interface Match {
  id: string;
  match_number: number;
  round: number;
  score1: number;
  score2: number;
  status: string;
  player1_id: string;
  player2_id: string;
  winner_id: string | null;
}

interface LiveMatchScoringProps {
  tournamentId: string;
}

const LiveMatchScoring = ({ tournamentId }: LiveMatchScoringProps) => {
  const [liveMatches, setLiveMatches] = useState<Match[]>([]);
  const [participants, setParticipants] = useState<Record<string, any>>({});

  useEffect(() => {
    // Fetch initial data
    fetchLiveMatches();
    fetchParticipants();

    // Subscribe to realtime updates
    const channel = supabase
      .channel("live-matches")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "matches",
          filter: `tournament_id=eq.${tournamentId}`,
        },
        (payload) => {
          console.log("Match update:", payload);
          fetchLiveMatches();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [tournamentId]);

  const fetchLiveMatches = async () => {
    const { data, error } = await supabase
      .from("matches")
      .select("*")
      .eq("tournament_id", tournamentId)
      .eq("status", "in_progress")
      .order("match_number", { ascending: true });

    if (!error && data) {
      setLiveMatches(data);
    }
  };

  const fetchParticipants = async () => {
    const { data, error } = await supabase
      .from("participants")
      .select("id, nickname, name");

    if (!error && data) {
      const participantsMap = data.reduce((acc, p) => {
        acc[p.id] = p;
        return acc;
      }, {} as Record<string, any>);
      setParticipants(participantsMap);
    }
  };

  if (liveMatches.length === 0) {
    return null;
  }

  return (
    <div className="mb-8">
      <h2 className="text-3xl font-bold mb-4 flex items-center gap-2">
        <Zap className="h-8 w-8 text-primary animate-pulse" />
        Live Matches
      </h2>
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {liveMatches.map((match) => {
          const player1 = participants[match.player1_id];
          const player2 = participants[match.player2_id];

          return (
            <Card key={match.id} className="card-hover border-primary animate-fade-in">
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span className="text-lg">
                    Round {match.round} - Match {match.match_number}
                  </span>
                  <Badge className="bg-red-500/20 text-red-400 pulse-glow">
                    LIVE
                  </Badge>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex justify-between items-center p-3 rounded-lg bg-secondary/30">
                    <span className="font-semibold">
                      {player1?.nickname || player1?.name || "TBD"}
                    </span>
                    <span className="text-2xl font-bold text-primary">
                      {match.score1}
                    </span>
                  </div>
                  <div className="text-center text-sm text-muted-foreground">VS</div>
                  <div className="flex justify-between items-center p-3 rounded-lg bg-secondary/30">
                    <span className="font-semibold">
                      {player2?.nickname || player2?.name || "TBD"}
                    </span>
                    <span className="text-2xl font-bold text-primary">
                      {match.score2}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
};

export default LiveMatchScoring;
