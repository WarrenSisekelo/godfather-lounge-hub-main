import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // Check for tournaments that should auto-advance
    const today = new Date().toISOString().split('T')[0];

    // 1. Auto-advance upcoming tournaments to active if date has passed and bracket exists
    const { data: upcomingTournaments } = await supabaseClient
      .from('tournaments')
      .select('id, date')
      .eq('status', 'upcoming')
      .lte('date', today);

    if (upcomingTournaments) {
      for (const tournament of upcomingTournaments) {
        // Check if bracket has been generated
        const { data: matches } = await supabaseClient
          .from('matches')
          .select('id')
          .eq('tournament_id', tournament.id)
          .limit(1);

        if (matches && matches.length > 0) {
          await supabaseClient
            .from('tournaments')
            .update({ status: 'active' })
            .eq('id', tournament.id);

          console.log(`Advanced tournament ${tournament.id} to active`);
        }
      }
    }

    // 2. Auto-complete tournaments where all matches are finished
    const { data: activeTournaments } = await supabaseClient
      .from('tournaments')
      .select('id')
      .eq('status', 'active');

    if (activeTournaments) {
      for (const tournament of activeTournaments) {
        const { data: pendingMatches } = await supabaseClient
          .from('matches')
          .select('id')
          .eq('tournament_id', tournament.id)
          .neq('status', 'completed');

        // If no pending matches, tournament is complete
        if (!pendingMatches || pendingMatches.length === 0) {
          await supabaseClient
            .from('tournaments')
            .update({ status: 'completed' })
            .eq('id', tournament.id);

          console.log(`Completed tournament ${tournament.id}`);
        }
      }
    }

    return new Response(
      JSON.stringify({ message: 'Tournament status updated successfully' }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200 }
    );
  } catch (error: any) {
    console.error('Error:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 }
    );
  }
});
