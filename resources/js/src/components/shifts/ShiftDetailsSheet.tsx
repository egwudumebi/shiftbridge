import { 
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { 
  MapPin, 
  Clock, 
  Calendar, 
  DollarSign, 
  Users, 
  Zap,
  FileText,
  Award,
  Loader2,
  CheckCircle
} from "lucide-react";

interface Shift {
  id: string;
  title: string;
  description: string | null;
  location_address: string;
  location_lat: number | null;
  location_lng: number | null;
  shift_date: string;
  start_time: string;
  end_time: string;
  hourly_rate: number;
  spots_available: number;
  spots_filled: number;
  required_skills: string[];
  required_certifications?: string[];
  is_urgent: boolean;
  notes?: string | null;
}

interface ShiftDetailsSheetProps {
  shift: Shift | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onApply?: (shiftId: string) => void;
  isApplying?: boolean;
  hasApplied?: boolean;
}

export const ShiftDetailsSheet = ({ 
  shift, 
  open, 
  onOpenChange,
  onApply,
  isApplying = false,
  hasApplied = false
}: ShiftDetailsSheetProps) => {
  if (!shift) return null;

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { 
      weekday: 'long', 
      month: 'long', 
      day: 'numeric',
      year: 'numeric'
    });
  };

  const formatTime = (timeStr: string) => {
    const [hours, minutes] = timeStr.split(':');
    const hour = parseInt(hours);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const hour12 = hour % 12 || 12;
    return `${hour12}:${minutes} ${ampm}`;
  };

  const calculateDuration = (start: string, end: string) => {
    const startDate = new Date(`2000-01-01T${start}`);
    const endDate = new Date(`2000-01-01T${end}`);
    let hours = (endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60);
    if (hours < 0) hours += 24;
    return hours;
  };

  const duration = calculateDuration(shift.start_time, shift.end_time);
  const totalPay = shift.hourly_rate * duration;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-lg overflow-y-auto">
        <SheetHeader className="text-left">
          <div className="flex items-center gap-2 flex-wrap">
            <SheetTitle className="text-xl font-display">{shift.title}</SheetTitle>
            {shift.is_urgent && (
              <Badge className="bg-cta/10 text-cta border-0">
                <Zap className="w-3 h-3 mr-1" />
                Urgent
              </Badge>
            )}
          </div>
          <SheetDescription className="sr-only">
            Details for shift: {shift.title}
          </SheetDescription>
        </SheetHeader>

        <div className="mt-6 space-y-6">
          {/* Pay Section */}
          <div className="bg-accent/5 rounded-lg p-4">
            <div className="flex justify-between items-center">
              <div>
                <p className="text-sm text-muted-foreground">Hourly Rate</p>
                <p className="text-3xl font-display font-bold text-accent">
                  ${shift.hourly_rate}<span className="text-base font-normal text-muted-foreground">/hr</span>
                </p>
              </div>
              <div className="text-right">
                <p className="text-sm text-muted-foreground">Total Earnings</p>
                <p className="text-2xl font-display font-semibold text-foreground">
                  ${totalPay.toFixed(0)}
                </p>
              </div>
            </div>
          </div>

          <Separator />

          {/* Schedule & Location */}
          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <Calendar className="w-5 h-5 text-muted-foreground mt-0.5" />
              <div>
                <p className="font-medium text-foreground">{formatDate(shift.shift_date)}</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Clock className="w-5 h-5 text-muted-foreground mt-0.5" />
              <div>
                <p className="font-medium text-foreground">
                  {formatTime(shift.start_time)} - {formatTime(shift.end_time)}
                </p>
                <p className="text-sm text-muted-foreground">{duration} hours</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <MapPin className="w-5 h-5 text-muted-foreground mt-0.5" />
              <div>
                <p className="font-medium text-foreground">{shift.location_address}</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Users className="w-5 h-5 text-muted-foreground mt-0.5" />
              <div>
                <p className="font-medium text-foreground">
                  {shift.spots_available - shift.spots_filled} of {shift.spots_available} spots available
                </p>
              </div>
            </div>
          </div>

          {/* Description */}
          {shift.description && (
            <>
              <Separator />
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <FileText className="w-4 h-4 text-muted-foreground" />
                  <h3 className="font-semibold text-foreground">Description</h3>
                </div>
                <p className="text-muted-foreground text-sm leading-relaxed">
                  {shift.description}
                </p>
              </div>
            </>
          )}

          {/* Required Skills */}
          {shift.required_skills && shift.required_skills.length > 0 && (
            <>
              <Separator />
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <Award className="w-4 h-4 text-muted-foreground" />
                  <h3 className="font-semibold text-foreground">Required Skills</h3>
                </div>
                <div className="flex flex-wrap gap-2">
                  {shift.required_skills.map((skill) => (
                    <Badge key={skill} variant="secondary">
                      {skill}
                    </Badge>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* Required Certifications */}
          {shift.required_certifications && shift.required_certifications.length > 0 && (
            <div>
              <div className="flex items-center gap-2 mb-3">
                <Award className="w-4 h-4 text-muted-foreground" />
                <h3 className="font-semibold text-foreground">Required Certifications</h3>
              </div>
              <div className="flex flex-wrap gap-2">
                {shift.required_certifications.map((cert) => (
                  <Badge key={cert} variant="outline">
                    {cert}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {/* Notes */}
          {shift.notes && (
            <>
              <Separator />
              <div>
                <h3 className="font-semibold text-foreground mb-2">Additional Notes</h3>
                <p className="text-muted-foreground text-sm bg-secondary/50 p-3 rounded-lg">
                  {shift.notes}
                </p>
              </div>
            </>
          )}

          {/* Apply Button */}
          {onApply && (
            <div className="pt-4">
              {hasApplied ? (
                <div className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-md bg-success/10 text-success font-medium">
                  <CheckCircle className="w-5 h-5" />
                  You've Applied for this Shift
                </div>
              ) : (
                <Button 
                  variant="cta" 
                  className="w-full"
                  onClick={() => onApply(shift.id)}
                  disabled={isApplying}
                >
                  {isApplying ? (
                    <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  ) : null}
                  Apply for this Shift
                </Button>
              )}
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
};
