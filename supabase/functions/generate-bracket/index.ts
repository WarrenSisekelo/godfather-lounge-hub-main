import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.75.0";
import { z } from "https://deno.land/x/zod@v3.22.4/mod.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const requestSchema = z.object({
  tournamentId: z.string().uuid({ message: 'Valid tournament ID required' }),
});

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Get auth token from header
    const authHeader = req.headers.get('authorization');
    if (!authHeader) {
      throw new Error('Missing authorization header');
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } }
    });

    // Verify user is admin
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) {
      throw new Error('Unauthorized');
    }

    const { data: roleData } = await supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', user.id)
      .eq('role', 'admin')
      .maybeSingle();

    if (!roleData) {
      throw new Error('Admin access required');
    }

    // Validate input
    const body = await req.json();
    const validated = requestSchema.parse(body);
    const { tournamentId } = validated;

    // Switch to service role for operations
    const supabaseServiceRole = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    // Get tournament details
    const { data: tournament, error: tournamentError } = await supabaseServiceRole
      .from('tournaments')
      .select('*')
      .eq('id', tournamentId)
      .single();

    if (tournamentError) throw tournamentError;

    // Get registered participants
    const { data: registrations, error: regError } = await supabaseServiceRole
      .from('tournament_registrations')
      .select('participant_id, participants(*)')
      .eq('tournament_id', tournamentId)
      .eq('waitlist', false);

    if (regError) throw regError;

    if (!registrations || registrations.length < 2) {
      throw new Error('Need at least 2 participants to generate bracket');
    }

    // Shuffle participants for random matchups
    const shuffled = [...registrations].sort(() => Math.random() - 0.5);
    
    // Calculate number of rounds needed
    const totalRounds = Math.ceil(Math.log2(shuffled.length));
    
    // Generate first round matches
    const matches = [];
    const matchesPerRound = Math.ceil(shuffled.length / 2);
    
    for (let i = 0; i < matchesPerRound; i++) {
      const player1 = shuffled[i * 2];
      const player2 = shuffled[i * 2 + 1];
      
      matches.push({
        tournament_id: tournamentId,
        round: 1,
        match_number: i + 1,
        player1_id: player1?.participant_id || null,
        player2_id: player2?.participant_id || null,
        status: 'pending',
        score1: 0,
        score2: 0,
      });
    }

    // Insert matches
    const { error: matchError } = await supabaseServiceRole
      .from('matches')
      .insert(matches);

    if (matchError) throw matchError;

    // Update tournament status to active
    const { error: updateError } = await supabaseServiceRole
      .from('tournaments')
      .update({ status: 'active' })
      .eq('id', tournamentId);

    if (updateError) throw updateError;

    return new Response(
      JSON.stringify({ 
        success: true, 
        matchesCreated: matches.length,
        totalRounds 
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    if (error instanceof z.ZodError) {
      return new Response(
        JSON.stringify({ 
          error: 'Invalid input', 
          details: error.errors.map(e => ({ field: e.path.join('.'), message: e.message }))
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.error('Bracket generation error:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});
