import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const Menu = () => {
  const drinks = [
    { name: "Godfather Cocktail", price: "R95", description: "Whisky, amaretto, premium blend" },
    { name: "Neon Martini", price: "R85", description: "Vodka, blue curaçao, lime" },
    { name: "Golden Manhattan", price: "R105", description: "Bourbon, vermouth, bitters" },
    { name: "Premium Whisky Selection", price: "R120+", description: "Ask about our collection" },
  ];

  const food = [
    { name: "Gourmet Burger", price: "R145", description: "Wagyu beef, truffle aioli, aged cheddar" },
    { name: "Lobster Sliders", price: "R185", description: "Three mini lobster rolls with saffron mayo" },
    { name: "Truffle Fries", price: "R75", description: "Hand-cut fries with truffle oil & parmesan" },
    { name: "Charcuterie Board", price: "R220", description: "Premium meats, cheeses, and accompaniments" },
  ];

  const appetizers = [
    { name: "Oysters on Ice", price: "R165", description: "Half dozen fresh oysters with mignonette" },
    { name: "Tuna Tartare", price: "R135", description: "Fresh tuna, avocado, sesame, crispy wontons" },
    { name: "Beef Carpaccio", price: "R125", description: "Thinly sliced beef, arugula, parmesan, truffle" },
    { name: "Calamari", price: "R95", description: "Crispy fried squid with aioli" },
  ];

  return (
    <div className="min-h-screen pt-24 pb-20 px-4">
      <div className="container mx-auto">
        <h1 className="text-5xl font-bold text-center mb-4 text-glow">Our Menu</h1>
        <p className="text-xl text-center text-muted-foreground mb-12">
          Premium drinks and exquisite cuisine
        </p>

        <Tabs defaultValue="drinks" className="max-w-4xl mx-auto">
          <TabsList className="grid w-full grid-cols-3 mb-8">
            <TabsTrigger value="drinks">Drinks</TabsTrigger>
            <TabsTrigger value="food">Main Courses</TabsTrigger>
            <TabsTrigger value="appetizers">Appetizers</TabsTrigger>
          </TabsList>

          <TabsContent value="drinks">
            <div className="grid gap-4">
              {drinks.map((item, index) => (
                <Card key={index} className="hover-lift">
                  <CardHeader>
                    <CardTitle className="flex justify-between items-center">
                      <span>{item.name}</span>
                      <span className="text-primary">{item.price}</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-muted-foreground">{item.description}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="food">
            <div className="grid gap-4">
              {food.map((item, index) => (
                <Card key={index} className="hover-lift">
                  <CardHeader>
                    <CardTitle className="flex justify-between items-center">
                      <span>{item.name}</span>
                      <span className="text-primary">{item.price}</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-muted-foreground">{item.description}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="appetizers">
            <div className="grid gap-4">
              {appetizers.map((item, index) => (
                <Card key={index} className="hover-lift">
                  <CardHeader>
                    <CardTitle className="flex justify-between items-center">
                      <span>{item.name}</span>
                      <span className="text-primary">{item.price}</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-muted-foreground">{item.description}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default Menu;
