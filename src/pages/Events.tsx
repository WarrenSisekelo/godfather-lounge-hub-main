import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Calendar, Music, Trophy } from "lucide-react";

const Events = () => {
  const events = [
    {
      title: "Friday DJ Night",
      date: "Every Friday",
      time: "9 PM - 2 AM",
      type: "DJ",
      description: "Top DJs spinning the hottest tracks all night long",
      icon: Music,
    },
    {
      title: "Saturday Live Music",
      date: "Every Saturday",
      time: "8 PM - 12 AM",
      type: "Live Music",
      description: "Live performances by talented local and international artists",
      icon: Music,
    },
    {
      title: "Sunday 8-Ball Tournament",
      date: "Every Sunday",
      time: "2 PM - 8 PM",
      type: "Tournament",
      description: "Compete for prizes in our legendary pool tournament",
      icon: Trophy,
    },
  ];

  const specials = [
    { day: "Monday", special: "Happy Hour 5-7 PM - 2 for 1 on selected drinks" },
    { day: "Tuesday", special: "Ladies Night - 50% off cocktails for ladies" },
    { day: "Wednesday", special: "Whisky Wednesday - Special prices on premium whisky" },
    { day: "Thursday", special: "Beer & Burger - R99 combo" },
    { day: "Friday", special: "Weekend Kickoff - Free appetizers with table bookings" },
    { day: "Saturday", special: "Premium Night - Exclusive cocktail menu" },
    { day: "Sunday", special: "Tournament Special - Free drinks for participants" },
  ];

  return (
    <div className="min-h-screen pt-24 pb-20 px-4">
      <div className="container mx-auto">
        <h1 className="text-5xl font-bold text-center mb-4 text-glow">Events & Specials</h1>
        <p className="text-xl text-center text-muted-foreground mb-12">
          Something exciting happening every day of the week
        </p>

        {/* Weekly Events */}
        <section className="mb-16">
          <h2 className="text-3xl font-bold mb-6 text-center">Weekly Events</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {events.map((event, index) => (
              <Card key={index} className="hover-lift">
                <CardHeader>
                  <div className="flex items-center justify-between mb-2">
                    <event.icon className="w-8 h-8 text-primary" />
                    <Badge variant="secondary">{event.type}</Badge>
                  </div>
                  <CardTitle>{event.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center mb-2 text-muted-foreground">
                    <Calendar className="w-4 h-4 mr-2" />
                    <span>{event.date}</span>
                  </div>
                  <p className="text-sm text-muted-foreground mb-2">{event.time}</p>
                  <p className="text-muted-foreground">{event.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        {/* Daily Specials */}
        <section>
          <h2 className="text-3xl font-bold mb-6 text-center">Daily Specials</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 max-w-5xl mx-auto">
            {specials.map((special, index) => (
              <Card key={index} className="hover-lift">
                <CardHeader>
                  <CardTitle className="text-primary">{special.day}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground">{special.special}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};

export default Events;
