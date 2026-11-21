import { format } from 'date-fns';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import {
  Eye,
  MapPin,
  Clock,
  DollarSign,
  Users,
  Zap,
  Calendar,
  Building2,
  CheckCircle2,
} from 'lucide-react';

interface ShiftPreviewData {
  title: string;
  description: string;
  location_address: string;
  shift_date: string;
  start_time: string;
  end_time: string;
  hourly_rate: string;
  spots_available: string;
  is_urgent: boolean;
  required_skills: string[];
  notes: string;
}

interface ShiftPreviewDialogProps {
  shiftData: ShiftPreviewData;
  employerName?: string;
}

export const ShiftPreviewDialog = ({ shiftData, employerName = "Your Company" }: ShiftPreviewDialogProps) => {
  const calculateDuration = () => {
    if (!shiftData.start_time || !shiftData.end_time) return 0;
    const start = new Date(`2000-01-01T${shiftData.start_time}`);
    const end = new Date(`2000-01-01T${shiftData.end_time}`);
    let hours = (end.getTime() - start.getTime()) / (1000 * 60 * 60);
    if (hours < 0) hours += 24;
    return hours;
  };

  const calculateTotalPay = () => {
    const rate = parseFloat(shiftData.hourly_rate) || 0;
    const hours = calculateDuration();
    return (rate * hours).toFixed(2);
  };

  const formatTime = (time: string) => {
    if (!time) return '--:--';
    const [hours, minutes] = time.split(':');
    const hour = parseInt(hours);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const displayHour = hour % 12 || 12;
    return `${displayHour}:${minutes} ${ampm}`;
  };

  const formatDate = (dateStr: string) => {
    if (!dateStr) return 'No date selected';
    try {
      return format(new Date(dateStr), 'EEEE, MMMM d, yyyy');
    } catch {
      return dateStr;
    }
  };

  const isFormValid = shiftData.title && shiftData.location_address && 
    shiftData.shift_date && shiftData.start_time && 
    shiftData.end_time && shiftData.hourly_rate;

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" className="gap-2">
          <Eye className="w-4 h-4" />
          Preview
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Eye className="w-5 h-5 text-accent" />
            Worker's View Preview
          </DialogTitle>
        </DialogHeader>

        <div className="mt-4 space-y-4">
          <p className="text-sm text-muted-foreground">
            This is how your shift will appear to workers browsing available shifts.
          </p>

          {/* Shift Card Preview */}
          <Card className="border-border overflow-hidden">
            <CardContent className="p-0">
              {/* Header with urgency badge */}
              <div className="p-4 border-b border-border bg-card">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      {shiftData.is_urgent && (
                        <Badge className="bg-cta text-cta-foreground gap-1">
                          <Zap className="w-3 h-3" />
                          Urgent
                        </Badge>
                      )}
                      <Badge variant="outline" className="text-success border-success">
                        Open
                      </Badge>
                    </div>
                    <h3 className="font-display text-xl font-semibold text-foreground">
                      {shiftData.title || 'Shift Title'}
                    </h3>
                    <div className="flex items-center gap-2 mt-1 text-muted-foreground">
                      <Building2 className="w-4 h-4" />
                      <span className="text-sm">{employerName}</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-display font-bold text-success">
                      ${shiftData.hourly_rate || '0'}/hr
                    </p>
                    <p className="text-sm text-muted-foreground">
                      ~${calculateTotalPay()} total
                    </p>
                  </div>
                </div>
              </div>

              {/* Details */}
              <div className="p-4 space-y-4">
                {/* Date & Time */}
                <div className="flex items-start gap-3">
                  <Calendar className="w-5 h-5 text-accent mt-0.5" />
                  <div>
                    <p className="font-medium text-foreground">
                      {formatDate(shiftData.shift_date)}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {formatTime(shiftData.start_time)} - {formatTime(shiftData.end_time)}
                      <span className="mx-2">•</span>
                      {calculateDuration().toFixed(1)} hours
                    </p>
                  </div>
                </div>

                {/* Location */}
                <div className="flex items-start gap-3">
                  <MapPin className="w-5 h-5 text-accent mt-0.5" />
                  <div>
                    <p className="font-medium text-foreground">Location</p>
                    <p className="text-sm text-muted-foreground">
                      {shiftData.location_address || 'No address provided'}
                    </p>
                  </div>
                </div>

                {/* Spots */}
                <div className="flex items-start gap-3">
                  <Users className="w-5 h-5 text-accent mt-0.5" />
                  <div>
                    <p className="font-medium text-foreground">Spots Available</p>
                    <p className="text-sm text-muted-foreground">
                      {shiftData.spots_available || '1'} position{parseInt(shiftData.spots_available) !== 1 ? 's' : ''} open
                    </p>
                  </div>
                </div>

                {/* Description */}
                {shiftData.description && (
                  <div className="pt-2 border-t border-border">
                    <p className="text-sm font-medium text-foreground mb-1">Description</p>
                    <p className="text-sm text-muted-foreground whitespace-pre-line">
                      {shiftData.description}
                    </p>
                  </div>
                )}

                {/* Required Skills */}
                {shiftData.required_skills.length > 0 && (
                  <div className="pt-2 border-t border-border">
                    <p className="text-sm font-medium text-foreground mb-2">Required Skills</p>
                    <div className="flex flex-wrap gap-2">
                      {shiftData.required_skills.map((skill, index) => (
                        <Badge key={index} variant="secondary" className="text-xs">
                          <CheckCircle2 className="w-3 h-3 mr-1" />
                          {skill}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                {/* Notes */}
                {shiftData.notes && (
                  <div className="pt-2 border-t border-border">
                    <p className="text-sm font-medium text-foreground mb-1">Additional Notes</p>
                    <p className="text-sm text-muted-foreground whitespace-pre-line">
                      {shiftData.notes}
                    </p>
                  </div>
                )}
              </div>

              {/* Apply Button Preview */}
              <div className="p-4 border-t border-border bg-muted/30">
                <Button className="w-full" disabled>
                  Apply for This Shift
                </Button>
                <p className="text-xs text-center text-muted-foreground mt-2">
                  Workers will click this button to apply
                </p>
              </div>
            </CardContent>
          </Card>

          {!isFormValid && (
            <div className="p-3 rounded-lg bg-cta/10 border border-cta/20">
              <p className="text-sm text-cta">
                ⚠️ Fill in all required fields to see a complete preview.
              </p>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};
