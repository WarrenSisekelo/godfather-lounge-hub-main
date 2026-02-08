import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Verify admin authentication
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      throw new Error('No authorization header');
    }

    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: userError } = await supabase.auth.getUser(token);
    
    if (userError || !user) {
      throw new Error('Invalid authentication');
    }

    const { data: roleData, error: roleError } = await supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', user.id)
      .eq('role', 'admin')
      .single();

    if (roleError || !roleData) {
      throw new Error('Admin access required');
    }

    const { type = 'minimal' } = await req.json();
    console.log(`Generating ${type} demo data`);

    const isComprehensive = type === 'comprehensive';
    const playerCount = isComprehensive ? 25 : 10;
    const tournamentCount = isComprehensive ? 8 : 3;

    // Generate players
    const players = [];
    const firstNames = ['Alex', 'Jordan', 'Taylor', 'Casey', 'Morgan', 'Riley', 'Drew', 'Quinn', 'Avery', 'Parker', 
                        'Reese', 'Jamie', 'Skyler', 'Dakota', 'Cameron', 'Blake', 'Sage', 'River', 'Phoenix', 'Rowan',
                        'Kai', 'London', 'Harley', 'Emerson', 'Finley'];
    const lastNames = ['Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis', 'Rodriguez', 'Martinez',
                       'Hernandez', 'Lopez', 'Gonzalez', 'Wilson', 'Anderson', 'Thomas', 'Taylor', 'Moore', 'Jackson', 'Martin',
                       'Lee', 'Walker', 'Hall', 'Allen', 'Young'];

    for (let i = 0; i < playerCount; i++) {
      const firstName = firstNames[i % firstNames.length];
      const lastName = lastNames[i % lastNames.length];
      const nickname = `${firstName}${i > 0 ? i : ''}`;
      
      players.push({
        name: `${firstName} ${lastName}`,
        email: `${nickname.toLowerCase()}@demo.com`,
        phone: `555-0${String(100 + i).padStart(3, '0')}`,
        nickname: nickname,
        elo_rating: 1000 + Math.floor(Math.random() * 500),
        peak_elo: 1200 + Math.floor(Math.random() * 600),
        total_wins: Math.floor(Math.random() * 15),
        total_losses: Math.floor(Math.random() * 10),
        total_tournaments: Math.floor(Math.random() * 8),
      });
    }

    const { data: insertedPlayers, error: playersError } = await supabase
      .from('participants')
      .insert(players)
      .select();

    if (playersError) throw playersError;
    console.log(`Created ${insertedPlayers.length} players`);

    // Generate tournaments
    const tournaments = [];
    const now = new Date();
    
    // Comprehensive: 3 upcoming, 2 active, 3 completed
    // Minimal: 1 upcoming, 1 active, 1 completed
    const upcomingCount = isComprehensive ? 3 : 1;
    const activeCount = isComprehensive ? 2 : 1;
    const completedCount = isComprehensive ? 3 : 1;

    const tournamentNames = [
      'Spring Championship', 'Summer Showdown', 'Fall Classic', 'Winter Warriors',
      'New Year Tournament', 'Mid-Season Masters', 'Elite Eight', 'Championship Series'
    ];

    let tournamentIndex = 0;
    
    // Upcoming tournaments
    for (let i = 0; i < upcomingCount; i++) {
      const futureDate = new Date(now);
      futureDate.setDate(now.getDate() + 7 + (i * 14));
      tournaments.push({
        name: tournamentNames[tournamentIndex++],
        date: futureDate.toISOString().split('T')[0],
        status: 'upcoming',
        max_participants: 32,
        current_participants: Math.floor(Math.random() * 15) + 5,
        total_rounds: 5
      });
    }

    // Active tournaments
    for (let i = 0; i < activeCount; i++) {
      const today = new Date(now);
      tournaments.push({
        name: tournamentNames[tournamentIndex++],
        date: today.toISOString().split('T')[0],
        status: 'active',
        max_participants: 32,
        current_participants: 16,
        total_rounds: 5
      });
    }

    // Completed tournaments
    for (let i = 0; i < completedCount; i++) {
      const pastDate = new Date(now);
      pastDate.setDate(now.getDate() - (30 + (i * 30)));
      tournaments.push({
        name: tournamentNames[tournamentIndex++],
        date: pastDate.toISOString().split('T')[0],
        status: 'completed',
        max_participants: 32,
        current_participants: 32,
        total_rounds: 5
      });
    }

    const { data: insertedTournaments, error: tournamentsError } = await supabase
      .from('tournaments')
      .insert(tournaments)
      .select();

    if (tournamentsError) throw tournamentsError;
    console.log(`Created ${insertedTournaments.length} tournaments`);

    // Generate registrations
    const registrations = [];
    for (const tournament of insertedTournaments) {
      const registrantCount = tournament.current_participants!;
      const shuffledPlayers = [...insertedPlayers].sort(() => Math.random() - 0.5);
      
      for (let i = 0; i < Math.min(registrantCount, shuffledPlayers.length); i++) {
        registrations.push({
          tournament_id: tournament.id,
          participant_id: shuffledPlayers[i].id,
          waitlist: false
        });
      }
    }

    const { error: registrationsError } = await supabase
      .from('tournament_registrations')
      .insert(registrations);

    if (registrationsError) throw registrationsError;
    console.log(`Created ${registrations.length} registrations`);

    // Generate matches for completed and active tournaments
    const completedTournaments = insertedTournaments.filter(t => t.status === 'completed');
    const activeTournaments = insertedTournaments.filter(t => t.status === 'active');
    
    for (const tournament of [...completedTournaments, ...activeTournaments]) {
      const { data: tournamentRegistrations } = await supabase
        .from('tournament_registrations')
        .select('participant_id')
        .eq('tournament_id', tournament.id);

      if (!tournamentRegistrations || tournamentRegistrations.length < 2) continue;

      const matches = [];
      const participants = tournamentRegistrations.map(r => r.participant_id);
      
      // Generate first round matches
      for (let i = 0; i < participants.length; i += 2) {
        if (i + 1 < participants.length) {
          const isCompleted = tournament.status === 'completed' || (tournament.status === 'active' && Math.random() > 0.5);
          const winnerId = isCompleted ? (Math.random() > 0.5 ? participants[i] : participants[i + 1]) : null;
          
          matches.push({
            tournament_id: tournament.id,
            player1_id: participants[i],
            player2_id: participants[i + 1],
            round: 1,
            match_number: i / 2 + 1,
            status: isCompleted ? 'completed' : 'pending',
            score1: isCompleted ? Math.floor(Math.random() * 11) : 0,
            score2: isCompleted ? Math.floor(Math.random() * 11) : 0,
            winner_id: winnerId
          });
        }
      }

      const { error: matchesError } = await supabase
        .from('matches')
        .insert(matches);

      if (matchesError) throw matchesError;
      console.log(`Created ${matches.length} matches for ${tournament.name}`);
    }

    // Generate bookings (only if comprehensive)
    if (isComprehensive) {
      const bookings = [];
      const occasions = ['Birthday Party', 'Corporate Event', 'Tournament Watch', 'Social Gathering', null];
      
      for (let i = 0; i < 15; i++) {
        const bookingDate = new Date(now);
        bookingDate.setDate(now.getDate() + Math.floor(Math.random() * 60) - 30);
        
        const bookingTime = `${String(12 + Math.floor(Math.random() * 8)).padStart(2, '0')}:00:00`;
        
        bookings.push({
          name: `${firstNames[i % firstNames.length]} ${lastNames[i % lastNames.length]}`,
          email: `booking${i}@demo.com`,
          phone: `555-1${String(100 + i).padStart(3, '0')}`,
          booking_date: bookingDate.toISOString().split('T')[0],
          booking_time: bookingTime,
          guests: Math.floor(Math.random() * 8) + 2,
          occasion: occasions[Math.floor(Math.random() * occasions.length)],
          status: Math.random() > 0.3 ? 'confirmed' : 'pending'
        });
      }

      const { error: bookingsError } = await supabase
        .from('bookings')
        .insert(bookings);

      if (bookingsError) throw bookingsError;
      console.log(`Created ${bookings.length} bookings`);
    }

    // Unlock achievements for top players (only if comprehensive)
    if (isComprehensive) {
      const { data: achievements } = await supabase
        .from('achievements')
        .select('id, code');

      if (achievements && achievements.length > 0) {
        const topPlayers = insertedPlayers
          .sort((a, b) => b.elo_rating! - a.elo_rating!)
          .slice(0, 10);

        const playerAchievements = [];
        for (const player of topPlayers) {
          const achievementCount = Math.floor(Math.random() * 3) + 1;
          const shuffledAchievements = [...achievements].sort(() => Math.random() - 0.5);
          
          for (let i = 0; i < Math.min(achievementCount, shuffledAchievements.length); i++) {
            playerAchievements.push({
              participant_id: player.id,
              achievement_id: shuffledAchievements[i].id
            });
          }
        }

        const { error: achievementsError } = await supabase
          .from('player_achievements')
          .insert(playerAchievements);

        if (achievementsError) throw achievementsError;
        console.log(`Created ${playerAchievements.length} achievement unlocks`);
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: `${isComprehensive ? 'Comprehensive' : 'Minimal'} demo data generated successfully`,
        data: {
          players: insertedPlayers.length,
          tournaments: insertedTournaments.length,
          registrations: registrations.length
        }
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error generating demo data:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
