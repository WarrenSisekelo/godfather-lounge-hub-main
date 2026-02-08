import { Card } from '@/components/ui/card';
import { Sparkles } from 'lucide-react';

const PromotionalBanner = () => {
  return (
    <Card className="bg-gradient-to-r from-primary/20 to-primary/10 border-primary/50 animate-fade-in">
      <div className="p-6 text-center">
        <div className="flex items-center justify-center gap-2 mb-2">
          <Sparkles className="h-6 w-6 text-primary animate-pulse" />
          <h3 className="text-xl font-bold">Tournament Special!</h3>
          <Sparkles className="h-6 w-6 text-primary animate-pulse" />
        </div>
        <p className="text-lg font-medium mb-1">
          Buy a burger and get a FREE shot during the tournament! 🍔🥃
        </p>
        <p className="text-sm text-muted-foreground">
          Valid only during active tournament hours
        </p>
      </div>
    </Card>
  );
};

export default PromotionalBanner;
