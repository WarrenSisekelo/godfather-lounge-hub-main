import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { z } from "https://deno.land/x/zod@v3.22.4/mod.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const requestSchema = z.object({
  participantId: z.string().uuid({ message: 'Valid participant ID required' }),
});

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const body = await req.json();
    const validated = requestSchema.parse(body);
    const { participantId } = validated;

    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // Get participant stats
    const { data: participant, error: participantError } = await supabaseClient
      .from('participants')
      .select('*')
      .eq('id', participantId)
      .single();

    if (participantError) throw participantError;

    // Get all achievements
    const { data: achievements, error: achievementsError } = await supabaseClient
      .from('achievements')
      .select('*');

    if (achievementsError) throw achievementsError;

    // Get already unlocked achievements
    const { data: unlockedAchievements, error: unlockedError } = await supabaseClient
      .from('player_achievements')
      .select('achievement_id')
      .eq('participant_id', participantId);

    if (unlockedError) throw unlockedError;

    const unlockedIds = new Set(unlockedAchievements?.map(a => a.achievement_id) || []);
    const newlyUnlocked: any[] = [];

    // Check each achievement
    for (const achievement of achievements || []) {
      if (unlockedIds.has(achievement.id)) continue;

      const req = achievement.requirement as any;
      let unlocked = false;

      switch (achievement.code) {
        case 'FIRST_WIN':
          unlocked = (participant.total_wins || 0) >= 1;
          break;
        case 'FIVE_WINS':
          unlocked = (participant.total_wins || 0) >= 5;
          break;
        case 'TEN_WINS':
          unlocked = (participant.total_wins || 0) >= 10;
          break;
        case 'TOURNAMENT_CHAMPION':
          unlocked = (participant.total_tournaments || 0) >= 1 && (participant.total_wins || 0) >= 5;
          break;
        case 'RISING_STAR':
          unlocked = (participant.elo_rating || 0) >= 1300;
          break;
        case 'ELO_MASTER':
          unlocked = (participant.elo_rating || 0) >= 1500;
          break;
        case 'VETERAN':
          unlocked = (participant.total_tournaments || 0) >= 10;
          break;
        case 'CONSISTENT_PLAYER':
          unlocked = (participant.win_rate || 0) >= 60 && (participant.total_wins || 0) >= 10;
          break;
      }

      if (unlocked) {
        const { error: insertError } = await supabaseClient
          .from('player_achievements')
          .insert({
            participant_id: participantId,
            achievement_id: achievement.id,
          });

        if (!insertError) {
          newlyUnlocked.push(achievement);

          // Create notification if user_id exists
          if (participant.user_id) {
            await supabaseClient
              .from('notifications')
              .insert({
                user_id: participant.user_id,
                title: '🏆 Achievement Unlocked!',
                message: `You've earned: ${achievement.name}`,
                type: 'achievement',
                action_url: `/player/${participantId}`,
              });
          }
        }
      }
    }

    console.log(`Checked achievements for ${participantId}: ${newlyUnlocked.length} newly unlocked`);

    return new Response(
      JSON.stringify({ 
        success: true,
        newlyUnlocked: newlyUnlocked.length,
        achievements: newlyUnlocked.map(a => a.name)
      }),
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
    
    console.error('Error checking achievements:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
