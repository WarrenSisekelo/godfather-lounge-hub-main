import { useEffect, useState } from 'react';
import { Clock } from 'lucide-react';

interface CountdownTimerProps {
  targetDate: string; // Tournament date
}

export const CountdownTimer = ({ targetDate }: CountdownTimerProps) => {
  const [timeLeft, setTimeLeft] = useState<{
    days: number;
    hours: number;
    minutes: number;
    seconds: number;
  } | null>(null);

  useEffect(() => {
    const calculateTimeLeft = () => {
      // Tournament starts at 3:00 PM on the given date
      const tournamentDate = new Date(targetDate);
      tournamentDate.setHours(15, 0, 0, 0); // Set to 3:00 PM
      
      const difference = tournamentDate.getTime() - new Date().getTime();
      
      if (difference > 0) {
        setTimeLeft({
          days: Math.floor(difference / (1000 * 60 * 60 * 24)),
          hours: Math.floor((difference / (1000 * 60 * 60)) % 24),
          minutes: Math.floor((difference / 1000 / 60) % 60),
          seconds: Math.floor((difference / 1000) % 60),
        });
      } else {
        setTimeLeft(null);
      }
    };

    calculateTimeLeft();
    const timer = setInterval(calculateTimeLeft, 1000);

    return () => clearInterval(timer);
  }, [targetDate]);

  if (!timeLeft) {
    return null;
  }

  return (
    <div className="flex items-center gap-2 text-sm font-medium">
      <Clock className="h-4 w-4 text-primary animate-pulse" />
      <div className="flex gap-1">
        {timeLeft.days > 0 && (
          <span className="bg-primary/20 px-2 py-1 rounded">
            {timeLeft.days}d
          </span>
        )}
        <span className="bg-primary/20 px-2 py-1 rounded">
          {String(timeLeft.hours).padStart(2, '0')}h
        </span>
        <span className="bg-primary/20 px-2 py-1 rounded">
          {String(timeLeft.minutes).padStart(2, '0')}m
        </span>
        <span className="bg-primary/20 px-2 py-1 rounded">
          {String(timeLeft.seconds).padStart(2, '0')}s
        </span>
      </div>
    </div>
  );
};
