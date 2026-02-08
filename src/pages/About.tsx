import { Card, CardContent } from "@/components/ui/card";
import { Clock, MapPin, Phone, Mail } from "lucide-react";

const About = () => {
  return (
    <div className="min-h-screen pt-24 pb-20 px-4">
      <div className="container mx-auto max-w-4xl">
        <h1 className="text-5xl font-bold text-center mb-4 text-glow">About Us</h1>
        <p className="text-xl text-center text-muted-foreground mb-12">
          The premier destination for luxury entertainment
        </p>

        <div className="space-y-12">
          {/* Story */}
          <section>
            <h2 className="text-3xl font-bold mb-4">Our Story</h2>
            <p className="text-muted-foreground leading-relaxed mb-4">
              The Godfather Lounge has been Cape Town's premier destination for upscale entertainment since its founding. 
              We've created a sophisticated atmosphere where luxury meets entertainment, offering an experience that goes 
              beyond the ordinary.
            </p>
            <p className="text-muted-foreground leading-relaxed">
              From our world-class DJs and live performances to our legendary Sunday 8-ball tournaments, every aspect 
              of The Godfather Lounge has been crafted to provide unforgettable experiences. Our premium bar serves 
              expertly crafted cocktails and an extensive selection of spirits, while our kitchen delivers exceptional 
              cuisine that perfectly complements your evening.
            </p>
          </section>

          {/* Contact Info */}
          <section>
            <h2 className="text-3xl font-bold mb-6">Visit Us</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Card className="hover-lift">
                <CardContent className="pt-6">
                  <div className="flex items-start space-x-4">
                    <MapPin className="w-6 h-6 text-primary mt-1" />
                    <div>
                      <h3 className="font-semibold mb-2">Location</h3>
                      <p className="text-muted-foreground">
                        123 Long Street<br />
                        Cape Town City Centre<br />
                        Cape Town, 8001<br />
                        South Africa
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="hover-lift">
                <CardContent className="pt-6">
                  <div className="flex items-start space-x-4">
                    <Clock className="w-6 h-6 text-primary mt-1" />
                    <div>
                      <h3 className="font-semibold mb-2">Opening Hours</h3>
                      <p className="text-muted-foreground">
                        Monday - Thursday: 5 PM - 12 AM<br />
                        Friday - Saturday: 5 PM - 2 AM<br />
                        Sunday: 2 PM - 10 PM
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="hover-lift">
                <CardContent className="pt-6">
                  <div className="flex items-start space-x-4">
                    <Phone className="w-6 h-6 text-primary mt-1" />
                    <div>
                      <h3 className="font-semibold mb-2">Phone</h3>
                      <p className="text-muted-foreground">
                        +27 21 555 0123
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="hover-lift">
                <CardContent className="pt-6">
                  <div className="flex items-start space-x-4">
                    <Mail className="w-6 h-6 text-primary mt-1" />
                    <div>
                      <h3 className="font-semibold mb-2">Email</h3>
                      <p className="text-muted-foreground">
                        info@godfatherlounge.com
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </section>

          {/* Map Placeholder */}
          <section>
            <Card className="overflow-hidden">
              <div className="aspect-video bg-muted flex items-center justify-center">
                <div className="text-center">
                  <MapPin className="w-12 h-12 text-primary mx-auto mb-2" />
                  <p className="text-muted-foreground">Map integration coming soon</p>
                </div>
              </div>
            </Card>
          </section>
        </div>
      </div>
    </div>
  );
};

export default About;
