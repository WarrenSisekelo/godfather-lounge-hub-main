import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.75.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const handler = async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    console.log("Fetching upcoming tournaments...");

    // Get tournaments happening tomorrow
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowDate = tomorrow.toISOString().split("T")[0];

    const { data: tournaments, error: tournamentsError } = await supabase
      .from("tournaments")
      .select("id, name, date")
      .eq("date", tomorrowDate)
      .eq("status", "upcoming");

    if (tournamentsError) throw tournamentsError;

    console.log(`Found ${tournaments?.length || 0} tournaments for tomorrow`);

    let emailsSent = 0;
    const errors: any[] = [];

    // For each tournament, get registered participants
    for (const tournament of tournaments || []) {
      const { data: registrations, error: regError } = await supabase
        .from("tournament_registrations")
        .select(`
          participant_id,
          participants!inner(name, email)
        `)
        .eq("tournament_id", tournament.id);

      if (regError) {
        console.error(`Error fetching registrations for ${tournament.name}:`, regError);
        errors.push({ tournament: tournament.name, error: regError.message });
        continue;
      }

      console.log(`Sending reminders to ${registrations?.length || 0} participants for ${tournament.name}`);

      // Send email to each participant
      for (const registration of registrations || []) {
        try {
          const participant = (registration as any).participants;
          
          await supabase.functions.invoke("send-email-notification", {
            body: {
              type: "upcoming_event",
              to: participant.email,
              data: {
                playerName: participant.name,
                eventDetails: {
                  name: tournament.name,
                  date: new Date(tournament.date).toLocaleDateString("en-US", {
                    weekday: "long",
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  }),
                  time: "TBD", // You can add time field to tournaments table if needed
                },
              },
            },
          });

          emailsSent++;
        } catch (emailError: any) {
          const participant = (registration as any).participants;
          console.error(`Failed to send email to ${participant?.email}:`, emailError);
          errors.push({ 
            participant: participant?.email || 'unknown', 
            tournament: tournament.name, 
            error: emailError?.message || 'Unknown error'
          });
        }
      }
    }

    console.log(`Reminder job complete. Emails sent: ${emailsSent}`);

    return new Response(
      JSON.stringify({
        success: true,
        emailsSent,
        tournamentsProcessed: tournaments?.length || 0,
        errors: errors.length > 0 ? errors : undefined,
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  } catch (error: any) {
    console.error("Error in send-tournament-reminders:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  }
};

serve(handler);
