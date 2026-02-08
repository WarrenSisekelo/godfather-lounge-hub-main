import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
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
      return new Response(
        JSON.stringify({ error: 'Missing authorization header' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } }
    });

    // Verify user is admin
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { data: roleData } = await supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', user.id)
      .eq('role', 'admin')
      .maybeSingle();

    if (!roleData) {
      return new Response(
        JSON.stringify({ error: 'Admin access required' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Validate input
    const body = await req.json();
    const validated = requestSchema.parse(body);
    const { tournamentId } = validated;

    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // Get tournament registrations with participant stats
    const { data: registrations, error: regError } = await supabaseClient
      .from('tournament_registrations')
      .select(`
        participant:participants (
          id,
          name,
          nickname,
          total_wins,
          total_losses,
          total_tournaments
        )
      `)
      .eq('tournament_id', tournamentId)
      .eq('waitlist', false);

    if (regError) throw regError;

    if (!registrations || registrations.length === 0) {
      return new Response(
        JSON.stringify({ error: 'No participants found for this tournament' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Prepare data for AI prediction
    const participantsData = registrations.map((reg: any) => {
      const participant = reg.participant;
      return {
        name: participant.nickname || participant.name,
        totalWins: participant.total_wins || 0,
        totalLosses: participant.total_losses || 0,
        totalTournaments: participant.total_tournaments || 0,
        winRate: (participant.total_wins || 0) + (participant.total_losses || 0) > 0
          ? ((participant.total_wins || 0) / ((participant.total_wins || 0) + (participant.total_losses || 0))) * 100
          : 0
      };
    });

    // Call Lovable AI for prediction
    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    if (!LOVABLE_API_KEY) {
      throw new Error('LOVABLE_API_KEY is not configured');
    }

    const aiResponse = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${LOVABLE_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: [
          {
            role: 'system',
            content: `You are an expert 8-ball pool tournament analyst. Analyze player statistics and predict the most likely winner.
Consider:
- Win rate (most important)
- Total wins (experience)
- Tournament participation (consistency)
- Recent form indicators

Provide predictions for top 3 most likely winners with confidence percentages.`
          },
          {
            role: 'user',
            content: `Analyze these tournament participants and predict the top 3 most likely winners:

${JSON.stringify(participantsData, null, 2)}

Return a JSON array of top 3 predictions in this exact format:
[
  { "name": "Player Name", "confidence": 85, "reasoning": "Brief explanation" },
  { "name": "Player Name", "confidence": 70, "reasoning": "Brief explanation" },
  { "name": "Player Name", "confidence": 55, "reasoning": "Brief explanation" }
]`
          }
        ],
      }),
    });

    if (!aiResponse.ok) {
      if (aiResponse.status === 429) {
        return new Response(
          JSON.stringify({ error: 'AI rate limit exceeded. Please try again later.' }),
          { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      if (aiResponse.status === 402) {
        return new Response(
          JSON.stringify({ error: 'AI credits exhausted. Please add credits to your workspace.' }),
          { status: 402, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      throw new Error(`AI Gateway error: ${aiResponse.status}`);
    }

    const aiData = await aiResponse.json();
    const content = aiData.choices?.[0]?.message?.content;

    if (!content) {
      throw new Error('No response from AI');
    }

    // Extract JSON from response
    const jsonMatch = content.match(/\[[\s\S]*\]/);
    const predictions = jsonMatch ? JSON.parse(jsonMatch[0]) : [];

    console.log('AI Predictions:', predictions);

    return new Response(
      JSON.stringify({ predictions }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      }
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
    
    console.error('Error in predict-winner function:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
