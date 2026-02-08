import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.75.0";
import { z } from "https://deno.land/x/zod@v3.22.4/mod.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const requestSchema = z.object({
  tournamentId: z.string().uuid({ message: 'Valid tournament ID required' }),
  format: z.enum(['csv', 'json']).optional().default('json'),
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
    const { tournamentId, format } = validated;

    const supabaseServiceRole = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    // Get tournament data
    const { data: tournament, error: tournamentError } = await supabaseServiceRole
      .from('tournaments')
      .select('*')
      .eq('id', tournamentId)
      .single();

    if (tournamentError) throw tournamentError;

    // Get matches
    const { data: matches, error: matchesError } = await supabaseServiceRole
      .from('matches')
      .select(`
        *,
        player1:participants!matches_player1_id_fkey(name, nickname),
        player2:participants!matches_player2_id_fkey(name, nickname),
        winner:participants!matches_winner_id_fkey(name, nickname)
      `)
      .eq('tournament_id', tournamentId)
      .order('round', { ascending: true });

    if (matchesError) throw matchesError;

    if (format === 'csv') {
      // Generate CSV
      const csv = [
        ['Round', 'Match', 'Player 1', 'Player 2', 'Score', 'Winner', 'Status'].join(','),
        ...matches.map((m: any) =>
          [
            m.round,
            m.match_number,
            m.player1?.nickname || m.player1?.name || 'TBD',
            m.player2?.nickname || m.player2?.name || 'TBD',
            `${m.score1 || 0}-${m.score2 || 0}`,
            m.winner?.nickname || m.winner?.name || 'TBD',
            m.status,
          ].join(',')
        ),
      ].join('\n');

      return new Response(csv, {
        headers: {
          ...corsHeaders,
          'Content-Type': 'text/csv',
          'Content-Disposition': `attachment; filename="${tournament.name}-results.csv"`,
        },
      });
    }

    // Return JSON for potential PDF generation
    return new Response(
      JSON.stringify({ tournament, matches }),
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

    console.error('Export error:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});
