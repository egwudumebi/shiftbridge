import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Calendar, Check, X } from 'lucide-react';
import { cn } from '@/lib/utils';

interface AvailabilityCalendarProps {
  availability: Record<string, boolean> | null;
  compact?: boolean;
  showTitle?: boolean;
}

const DAYS = [
  { key: 'monday', label: 'Mon', fullLabel: 'Monday' },
  { key: 'tuesday', label: 'Tue', fullLabel: 'Tuesday' },
  { key: 'wednesday', label: 'Wed', fullLabel: 'Wednesday' },
  { key: 'thursday', label: 'Thu', fullLabel: 'Thursday' },
  { key: 'friday', label: 'Fri', fullLabel: 'Friday' },
  { key: 'saturday', label: 'Sat', fullLabel: 'Saturday' },
  { key: 'sunday', label: 'Sun', fullLabel: 'Sunday' },
];

export const AvailabilityCalendar = ({ 
  availability, 
  compact = false,
  showTitle = true 
}: AvailabilityCalendarProps) => {
  const defaultAvailability: Record<string, boolean> = {
    monday: true,
    tuesday: true,
    wednesday: true,
    thursday: true,
    friday: true,
    saturday: false,
    sunday: false,
  };

  const actualAvailability = availability || defaultAvailability;
  const availableDays = DAYS.filter(d => actualAvailability[d.key]).length;

  if (compact) {
    return (
      <div className="flex flex-wrap gap-1">
        {DAYS.map((day) => {
          const isAvailable = actualAvailability[day.key];
          return (
            <Badge
              key={day.key}
              variant="outline"
              className={cn(
                "text-xs px-2 py-0.5",
                isAvailable 
                  ? "bg-green-500/10 text-green-600 border-green-500/20" 
                  : "bg-muted text-muted-foreground"
              )}
            >
              {day.label}
            </Badge>
          );
        })}
      </div>
    );
  }

  return (
    <Card>
      {showTitle && (
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Calendar className="h-4 w-4 text-primary" />
            Weekly Availability
            <Badge variant="secondary" className="ml-auto">
              {availableDays}/7 days
            </Badge>
          </CardTitle>
        </CardHeader>
      )}
      <CardContent className={showTitle ? "" : "pt-4"}>
        <div className="grid grid-cols-7 gap-2">
          {DAYS.map((day) => {
            const isAvailable = actualAvailability[day.key];
            return (
              <div
                key={day.key}
                className={cn(
                  "flex flex-col items-center justify-center p-3 rounded-lg transition-colors",
                  isAvailable 
                    ? "bg-green-500/10 border border-green-500/20" 
                    : "bg-muted border border-border"
                )}
              >
                <span className={cn(
                  "text-xs font-medium mb-1",
                  isAvailable ? "text-green-600" : "text-muted-foreground"
                )}>
                  {day.label}
                </span>
                {isAvailable ? (
                  <Check className="h-4 w-4 text-green-500" />
                ) : (
                  <X className="h-4 w-4 text-muted-foreground" />
                )}
              </div>
            );
          })}
        </div>

        <div className="flex items-center gap-4 mt-4 pt-3 border-t text-xs text-muted-foreground">
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded bg-green-500/20 border border-green-500/30" />
            <span>Available</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded bg-muted border" />
            <span>Not Available</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default AvailabilityCalendar;
