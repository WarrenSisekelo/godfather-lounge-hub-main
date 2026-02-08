import { Trophy } from 'lucide-react';

interface LoadingSpinnerProps {
  message?: string;
}

export const LoadingSpinner = ({ message = 'Loading...' }: LoadingSpinnerProps) => {
  return (
    <div className="min-h-screen py-20 flex items-center justify-center">
      <div className="text-center fade-in">
        <div className="animate-pulse mb-4">
          <Trophy className="h-16 w-16 mx-auto text-primary pulse-glow" />
        </div>
        <p className="text-lg text-muted-foreground">{message}</p>
      </div>
    </div>
  );
};
