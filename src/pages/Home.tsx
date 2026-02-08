import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Calendar, Trophy, Music, Users } from "lucide-react";
import { Link } from "react-router-dom";
import heroImage from "@/assets/hero-lounge.jpg";

const Home = () => {
  const features = [
    {
      icon: Calendar,
      title: "Weekly Events",
      description: "DJ nights, live music, and special performances every week",
    },
    {
      icon: Trophy,
      title: "Sunday Tournaments",
      description: "Join our legendary 8-ball pool tournaments every Sunday",
    },
    {
      icon: Music,
      title: "Live Entertainment",
      description: "Top DJs and artists performing throughout the week",
    },
    {
      icon: Users,
      title: "Private Events",
      description: "Book the venue for birthdays, corporate events, and celebrations",
    },
  ];

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="relative h-[90vh] flex items-center justify-center overflow-hidden">
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{
            backgroundImage: `url(${heroImage})`,
          }}
        >
          <div className="absolute inset-0 bg-gradient-to-b from-background/50 via-background/70 to-background" />
        </div>

        <div className="relative z-10 text-center px-4 max-w-4xl mx-auto">
          <h1 className="text-5xl md:text-7xl font-bold mb-6 text-glow animate-fade-in">
            Welcome to The Godfather <span className="text-primary">Lounge</span>
          </h1>
          <p className="text-xl md:text-2xl mb-8 text-muted-foreground animate-fade-in">
            Where luxury meets entertainment. Premium drinks, exceptional food, and unforgettable nights.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center animate-fade-in">
            <Link to="/bookings">
              <Button size="lg" className="gradient-primary hover-lift">
                Book Your Table
              </Button>
            </Link>
            <Link to="/menu">
              <Button size="lg" variant="outline" className="hover-lift">
                View Menu
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 px-4">
        <div className="container mx-auto">
          <h2 className="text-4xl font-bold text-center mb-12 text-glow">
            Experience The Difference
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map((feature, index) => (
              <Card
                key={index}
                className="bg-card/50 backdrop-blur-sm border-border hover-lift animate-fade-in"
                style={{ animationDelay: `${index * 0.1}s` }}
              >
                <CardContent className="p-6 text-center">
                  <feature.icon className="w-12 h-12 mx-auto mb-4 text-primary" />
                  <h3 className="text-xl font-semibold mb-2">{feature.title}</h3>
                  <p className="text-muted-foreground">{feature.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Specials Section */}
      <section className="py-20 px-4 bg-card/30">
        <div className="container mx-auto text-center">
          <h2 className="text-4xl font-bold mb-6 text-glow">Daily Specials</h2>
          <p className="text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
            Check out our amazing deals throughout the week. From happy hour to weekend specials, there's always something exciting happening.
          </p>
          <Link to="/events">
            <Button size="lg" className="gradient-primary hover-lift">
              View All Specials
            </Button>
          </Link>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-4">
        <div className="container mx-auto">
          <Card className="bg-gradient-neon p-12 text-center hover-lift">
            <CardContent>
              <h2 className="text-4xl font-bold mb-4">Ready for an Unforgettable Night?</h2>
              <p className="text-xl mb-8 opacity-90">
                Book your table now and be part of the Godfather Lounge experience
              </p>
              <Link to="/bookings">
                <Button size="lg" variant="secondary" className="hover-lift">
                  Reserve Your Spot
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </section>
    </div>
  );
};

export default Home;
