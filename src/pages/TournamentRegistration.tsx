import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useTournament } from '@/hooks/useTournaments';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/useAuth';
import { z } from 'zod';
import { ArrowLeft, User } from 'lucide-react';

const registrationSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(100),
  email: z.string().trim().email('Invalid email address').max(255),
  phone: z.string().trim().max(20).optional(),
  nickname: z.string().trim().max(50).optional(),
});

const TournamentRegistration = () => {
  const { id } = useParams<{ id: string }>();
  const { data: tournament, isLoading } = useTournament(id!);
  const { toast } = useToast();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    nickname: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    // Pre-fill form if user is logged in
    if (user) {
      loadUserProfile();
    }
  }, [user]);

  const loadUserProfile = async () => {
    if (!user) return;
    
    const { data: profile } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single();

    if (profile) {
      setFormData({
        name: profile.name || '',
        email: user.email || '',
        phone: profile.phone || '',
        nickname: profile.nickname || '',
      });
    } else {
      setFormData({
        ...formData,
        email: user.email || '',
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});

    try {
      const validated = registrationSchema.parse(formData);
      setIsSubmitting(true);

      // Check if participant already exists by email
      const { data: existingParticipant } = await supabase
        .from('participants')
        .select('id')
        .eq('email', validated.email)
        .maybeSingle();

      let participantId: string;

      if (existingParticipant) {
        participantId = existingParticipant.id;
        
        // Update participant with user_id if logged in and not already set
        if (user) {
          await supabase
            .from('participants')
            .update({ user_id: user.id })
            .eq('id', participantId)
            .is('user_id', null);
        }
      } else {
        // Create new participant
        const { data: newParticipant, error: participantError } = await supabase
          .from('participants')
          .insert({
            name: validated.name,
            email: validated.email,
            phone: validated.phone || null,
            nickname: validated.nickname || null,
            user_id: user?.id || null,
          })
          .select()
          .single();

        if (participantError) throw participantError;
        participantId = newParticipant.id;
      }

      // Check if already registered for this tournament
      const { data: existingReg } = await supabase
        .from('tournament_registrations')
        .select('id')
        .eq('tournament_id', id!)
        .eq('participant_id', participantId)
        .maybeSingle();

      if (existingReg) {
        toast({
          title: 'Already Registered',
          description: 'You are already registered for this tournament.',
          variant: 'destructive',
        });
        return;
      }

      // Register for tournament
      const isWaitlist = tournament && tournament.current_participants >= tournament.max_participants;

      const { error: regError } = await supabase
        .from('tournament_registrations')
        .insert({
          tournament_id: id!,
          participant_id: participantId,
          waitlist: isWaitlist,
        });

      if (regError) throw regError;

      if (!isWaitlist) {
        const { error: updateError } = await supabase
          .from('tournaments')
          .update({
            current_participants: (tournament?.current_participants || 0) + 1,
          })
          .eq('id', id!);

        if (updateError) throw updateError;
      }

      // Send confirmation email
      if (!isWaitlist) {
        try {
          await supabase.functions.invoke("send-email-notification", {
            body: {
              type: "tournament_registration",
              to: validated.email,
              data: {
                playerName: validated.name,
                tournamentName: tournament?.name,
                tournamentDate: new Date(tournament?.date || '').toLocaleDateString("en-US", {
                  weekday: "long",
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                }),
              },
            },
          });
        } catch (emailError) {
          console.error("Failed to send confirmation email:", emailError);
          // Don't fail the registration if email fails
        }
      }

      toast({
        title: isWaitlist ? 'Added to Waitlist' : 'Registration Successful!',
        description: isWaitlist
          ? 'You have been added to the waitlist. We will contact you if a spot opens up.'
          : 'You are registered for the tournament. Check your email for confirmation!',
      });

      navigate(`/tournaments/${id}`);
    } catch (error) {
      if (error instanceof z.ZodError) {
        const fieldErrors: Record<string, string> = {};
        error.errors.forEach((err) => {
          if (err.path[0]) {
            fieldErrors[err.path[0] as string] = err.message;
          }
        });
        setErrors(fieldErrors);
      } else {
        toast({
          title: 'Registration Failed',
          description: 'An error occurred during registration. Please try again.',
          variant: 'destructive',
        });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return <div className="min-h-screen py-20 flex items-center justify-center">Loading...</div>;
  }

  return (
    <div className="min-h-screen py-20">
      <div className="container mx-auto px-4 max-w-2xl">
        <Button
          variant="ghost"
          onClick={() => navigate(`/tournaments/${id}`)}
          className="mb-6"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Tournament
        </Button>

        {!user && (
          <Card className="mb-6 bg-primary/10 border-primary/20">
            <CardContent className="pt-6">
              <div className="flex items-start gap-4">
                <User className="h-5 w-5 text-primary mt-1" />
                <div className="flex-1">
                  <h3 className="font-semibold mb-1">Already have an account?</h3>
                  <p className="text-sm text-muted-foreground mb-3">
                    Sign in to register faster and track your tournament history
                  </p>
                  <Button onClick={() => navigate('/auth')} variant="outline" size="sm">
                    Sign In / Create Account
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader>
            <CardTitle className="text-3xl">Register for {tournament?.name}</CardTitle>
            <CardDescription>
              {user 
                ? 'Confirm your details below to complete registration.'
                : 'Fill in your details to register for the tournament. Registration closes at 2:30 PM on tournament day.'
              }
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="name">Full Name *</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className={errors.name ? 'border-destructive' : ''}
                />
                {errors.name && <p className="text-sm text-destructive">{errors.name}</p>}
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">Email Address *</Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className={errors.email ? 'border-destructive' : ''}
                />
                {errors.email && <p className="text-sm text-destructive">{errors.email}</p>}
              </div>

              <div className="space-y-2">
                <Label htmlFor="phone">Phone Number (Optional)</Label>
                <Input
                  id="phone"
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="nickname">Nickname (Optional)</Label>
                <Input
                  id="nickname"
                  value={formData.nickname}
                  onChange={(e) => setFormData({ ...formData, nickname: e.target.value })}
                  placeholder="How you want to appear on the bracket"
                />
              </div>

              <Button type="submit" disabled={isSubmitting} className="w-full">
                {isSubmitting ? 'Registering...' : 'Complete Registration'}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default TournamentRegistration;
