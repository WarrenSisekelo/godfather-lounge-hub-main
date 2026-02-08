import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useState } from "react";

const Contact = () => {
  const { user } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);
    const formData = new FormData(e.currentTarget);

    try {
      const { error } = await supabase.from("contact_messages").insert({
        user_id: user?.id || null,
        name: formData.get("name") as string,
        email: formData.get("email") as string,
        phone: formData.get("phone") as string || null,
        message: formData.get("message") as string,
      });

      if (error) throw error;

      toast.success("Message sent! We'll get back to you soon.");
      e.currentTarget.reset();
    } catch (error: any) {
      console.error("Contact error:", error);
      toast.error(error.message || "Failed to send message. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen pt-24 pb-20 px-4">
      <div className="container mx-auto max-w-2xl">
        <h1 className="text-5xl font-bold text-center mb-4 text-glow">Contact Us</h1>
        <p className="text-xl text-center text-muted-foreground mb-12">
          Have a question? We'd love to hear from you
        </p>

        <Card className="hover-lift">
          <CardHeader>
            <CardTitle>Send us a message</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <Label htmlFor="name">Name</Label>
                <Input
                  id="name"
                  name="name"
                  placeholder="Your name"
                  required
                  className="mt-2"
                />
              </div>

              <div>
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  placeholder="your@email.com"
                  required
                  className="mt-2"
                />
              </div>

              <div>
                <Label htmlFor="phone">Phone (optional)</Label>
                <Input
                  id="phone"
                  name="phone"
                  type="tel"
                  placeholder="+27 21 555 0123"
                  className="mt-2"
                />
              </div>

              <div>
                <Label htmlFor="message">Message</Label>
                <Textarea
                  id="message"
                  name="message"
                  placeholder="Your message..."
                  required
                  className="mt-2 min-h-[150px]"
                />
              </div>

              <Button 
                type="submit" 
                className="w-full gradient-primary"
                disabled={isSubmitting}
              >
                {isSubmitting ? "Sending..." : "Send Message"}
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="mt-12 text-center">
          <p className="text-muted-foreground mb-4">Or reach us directly:</p>
          <div className="space-y-2">
            <p className="text-foreground">
              <strong>Phone:</strong> +27 21 555 0123
            </p>
            <p className="text-foreground">
              <strong>Email:</strong> info@godfatherlounge.com
            </p>
            <p className="text-foreground">
              <strong>Address:</strong> 123 Long Street, Cape Town City Centre, 8001
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Contact;
