import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { Resend } from "https://esm.sh/resend@4.0.0";

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface EmailRequest {
  type: "tournament_registration" | "match_result" | "upcoming_event";
  to: string;
  data: {
    playerName?: string;
    tournamentName?: string;
    tournamentDate?: string;
    matchResult?: {
      opponent: string;
      score: string;
      result: "win" | "loss";
    };
    eventDetails?: {
      name: string;
      date: string;
      time: string;
    };
  };
}

const getEmailContent = (request: EmailRequest) => {
  const { type, data } = request;

  switch (type) {
    case "tournament_registration":
      return {
        subject: `Registration Confirmed: ${data.tournamentName}`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h1 style="color: #2563eb;">Registration Confirmed!</h1>
            <p>Hi ${data.playerName},</p>
            <p>You have successfully registered for <strong>${data.tournamentName}</strong>.</p>
            <p><strong>Tournament Date:</strong> ${data.tournamentDate}</p>
            <p>We look forward to seeing you there! Good luck!</p>
            <hr style="margin: 20px 0; border: none; border-top: 1px solid #e5e7eb;">
            <p style="color: #6b7280; font-size: 14px;">
              If you have any questions, please contact us.
            </p>
          </div>
        `,
      };

    case "match_result":
      const resultColor = data.matchResult?.result === "win" ? "#10b981" : "#ef4444";
      const resultText = data.matchResult?.result === "win" ? "Victory!" : "Match Complete";
      return {
        subject: `Match Result: ${resultText}`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h1 style="color: ${resultColor};">${resultText}</h1>
            <p>Hi ${data.playerName},</p>
            <p>Your match in <strong>${data.tournamentName}</strong> has been completed.</p>
            <div style="background: #f3f4f6; padding: 20px; border-radius: 8px; margin: 20px 0;">
              <p style="margin: 5px 0;"><strong>Opponent:</strong> ${data.matchResult?.opponent}</p>
              <p style="margin: 5px 0;"><strong>Final Score:</strong> ${data.matchResult?.score}</p>
              <p style="margin: 5px 0;"><strong>Result:</strong> <span style="color: ${resultColor}; font-weight: bold;">${data.matchResult?.result?.toUpperCase()}</span></p>
            </div>
            ${data.matchResult?.result === "win" 
              ? "<p>Congratulations on your victory! Keep up the great work!</p>" 
              : "<p>Great effort! Keep training and you'll come back stronger!</p>"
            }
            <hr style="margin: 20px 0; border: none; border-top: 1px solid #e5e7eb;">
            <p style="color: #6b7280; font-size: 14px;">
              Check your profile for updated stats and rankings.
            </p>
          </div>
        `,
      };

    case "upcoming_event":
      return {
        subject: `Reminder: ${data.eventDetails?.name} Tomorrow!`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h1 style="color: #f59e0b;">Tournament Reminder</h1>
            <p>Hi ${data.playerName},</p>
            <p>This is a friendly reminder that you're registered for:</p>
            <div style="background: #fef3c7; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #f59e0b;">
              <h2 style="margin-top: 0; color: #92400e;">${data.eventDetails?.name}</h2>
              <p style="margin: 5px 0;"><strong>Date:</strong> ${data.eventDetails?.date}</p>
              <p style="margin: 5px 0;"><strong>Time:</strong> ${data.eventDetails?.time}</p>
            </div>
            <p>Make sure to arrive early and bring your A-game!</p>
            <p><strong>Important reminders:</strong></p>
            <ul>
              <li>Arrive at least 15 minutes before the start time</li>
              <li>Bring valid ID for check-in</li>
              <li>Review tournament rules on our website</li>
            </ul>
            <hr style="margin: 20px 0; border: none; border-top: 1px solid #e5e7eb;">
            <p style="color: #6b7280; font-size: 14px;">
              Good luck! We're excited to see you compete!
            </p>
          </div>
        `,
      };

    default:
      throw new Error(`Unknown email type: ${type}`);
  }
};

const handler = async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const emailRequest: EmailRequest = await req.json();
    console.log("Processing email request:", emailRequest.type);

    const { subject, html } = getEmailContent(emailRequest);

    const emailResponse = await resend.emails.send({
      from: "Tournament Notifications <onboarding@resend.dev>",
      to: [emailRequest.to],
      subject,
      html,
    });

    console.log("Email sent successfully:", emailResponse);

    return new Response(
      JSON.stringify({ success: true, id: emailResponse.data?.id }),
      {
        status: 200,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  } catch (error: any) {
    console.error("Error sending email:", error);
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
