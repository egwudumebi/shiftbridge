import { useState, useEffect } from 'react';
import { format, isSameDay } from 'date-fns';
import { 
  Clock, 
  MapPin, 
  DollarSign, 
  LogIn, 
  LogOut, 
  Loader2, 
  Navigation, 
  CheckCircle,
  AlertTriangle,
  CalendarCheck
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/contexts/AuthContext';
import { apiClient, getApiErrorMessage, unwrapData } from '@/api/client';
import { useToast } from '@/hooks/use-toast';
import { useGeolocation } from '@/hooks/useGeolocation';
import { validateCheckInLocation, checkLateStatus, canCheckInNow } from '@/lib/geo-utils';
import { cn, dateOnly, getTodayString } from '@/lib/utils';

const MAX_CHECKIN_DISTANCE_MILES = 0.5;

interface TodayShift {
  applicationId: string;
  shiftId: string;
  title: string;
  startTime: string;
  endTime: string;
  hourlyRate: number;
  locationAddress: string;
  locationLat: number | null;
  locationLng: number | null;
  shiftDate: string;
  shiftStatus: string;
}

interface AttendanceRecord {
  id: string;
  status: string;
  check_in_time: string | null;
  check_out_time: string | null;
}

export const TodayShiftWidget = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const { getCurrentPosition } = useGeolocation();
  const [todayShifts, setTodayShifts] = useState<TodayShift[]>([]);
  const [attendanceRecords, setAttendanceRecords] = useState<Map<string, AttendanceRecord>>(new Map());
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [locationStatus, setLocationStatus] = useState<'idle' | 'fetching' | 'success' | 'error'>('idle');

  useEffect(() => {
    if (user) {
      fetchTodayShifts();
    }
  }, [user]);

  const fetchTodayShifts = async () => {
    try {
      const today = getTodayString();
      const data = unwrapData<any[]>(await apiClient.get('/shift-applications', {
        params: { status: 'approved,accepted,confirmed' },
      })) || [];

      const shifts: TodayShift[] = [];
      const attendanceMap = new Map<string, AttendanceRecord>();

      for (const app of data) {
        if (!app.shift) continue;
        const shift = app.shift;
        if (dateOnly(shift.shift_date) === today && shift.status !== 'cancelled') {
          shifts.push({
            applicationId: app.id,
            shiftId: shift.id,
            title: shift.title,
            startTime: shift.start_time,
            endTime: shift.end_time,
            hourlyRate: shift.hourly_rate,
            locationAddress: shift.location_address,
            locationLat: shift.location_lat,
            locationLng: shift.location_lng,
            shiftDate: dateOnly(shift.shift_date),
            shiftStatus: shift.status,
          });
          if (app.attendance) {
            attendanceMap.set(app.id, app.attendance);
          }
        }
      }

      setTodayShifts(shifts);
      setAttendanceRecords(attendanceMap);
    } catch (error) {
      console.error('Error fetching today shifts:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCheckIn = async (shift: TodayShift) => {
    setActionLoading(shift.applicationId);
    setLocationStatus('fetching');

    try {
      if (shift.shiftStatus === 'completed' || shift.shiftStatus === 'cancelled') {
        toast({
          title: 'Shift No Longer Active',
          description: 'This shift has been completed or cancelled by the employer.',
          variant: 'destructive',
        });
        fetchTodayShifts();
        setActionLoading(null);
        return;
      }

      if (attendanceRecords.get(shift.applicationId)?.check_in_time) {
        toast({
          title: 'Already Checked In',
          description: 'You have already checked in for this shift.',
          variant: 'destructive',
        });
        fetchTodayShifts();
        setActionLoading(null);
        return;
      }

      let latitude: number | null = null;
      let longitude: number | null = null;

      try {
        const position = await getCurrentPosition();
        latitude = position.latitude;
        longitude = position.longitude;

        const validation = validateCheckInLocation(
          latitude,
          longitude,
          shift.locationLat,
          shift.locationLng,
          MAX_CHECKIN_DISTANCE_MILES
        );

        if (!validation.isValid) {
          toast({
            title: 'Too Far From Shift Location',
            description: validation.message,
            variant: 'destructive',
          });
          setActionLoading(null);
          setLocationStatus('error');
          return;
        }

        setLocationStatus('success');
      } catch (locError) {
        if (shift.locationLat && shift.locationLng) {
          toast({
            title: 'Location Required',
            description: 'Please enable location services to check in.',
            variant: 'destructive',
          });
          setActionLoading(null);
          setLocationStatus('error');
          return;
        }
        setLocationStatus('error');
      }

      const checkInTime = new Date();
      const lateStatus = checkLateStatus(checkInTime, shift.startTime, shift.shiftDate);
      let notes = lateStatus.isLate ? `Late check-in: ${lateStatus.minutesLate} minutes late` : null;

      await apiClient.post('/attendance/check-in', {
        shift_application_id: shift.applicationId,
        check_in_location_lat: latitude,
        check_in_location_lng: longitude,
        notes,
      });

      if (lateStatus.isLate) {
        toast({
          title: 'Checked In (Late)',
          description: `You checked in ${lateStatus.minutesLate} minutes late.`,
          variant: 'destructive',
        });
      } else {
        toast({
          title: 'Checked In!',
          description: `You've successfully checked in to ${shift.title}.`,
        });
      }

      fetchTodayShifts();
    } catch (error: any) {
      toast({
        title: 'Check-in Failed',
        description: getApiErrorMessage(error) || error.message || 'Failed to check in',
        variant: 'destructive',
      });
    } finally {
      setActionLoading(null);
      setLocationStatus('idle');
    }
  };

  const handleCheckOut = async (shift: TodayShift) => {
    setActionLoading(shift.applicationId);
    setLocationStatus('fetching');

    try {
      const attendance = attendanceRecords.get(shift.applicationId);
      if (!attendance) {
        toast({
          title: 'Error',
          description: 'You must check in first',
          variant: 'destructive',
        });
        return;
      }

      let latitude: number | null = null;
      let longitude: number | null = null;

      try {
        const position = await getCurrentPosition();
        latitude = position.latitude;
        longitude = position.longitude;
        setLocationStatus('success');
      } catch {
        setLocationStatus('error');
      }

      await apiClient.post('/attendance/check-out', {
        shift_application_id: shift.applicationId,
        check_out_location_lat: latitude,
        check_out_location_lng: longitude,
      });

      toast({
        title: 'Checked Out!',
        description: 'Shift completed. Great work!',
      });

      fetchTodayShifts();
    } catch (error: any) {
      toast({
        title: 'Check-out Failed',
        description: getApiErrorMessage(error) || error.message || 'Failed to check out',
        variant: 'destructive',
      });
    } finally {
      setActionLoading(null);
      setLocationStatus('idle');
    }
  };

  const formatTime = (timeStr: string) => {
    const [hours, minutes] = timeStr.split(':');
    const hour = parseInt(hours);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const hour12 = hour % 12 || 12;
    return `${hour12}:${minutes} ${ampm}`;
  };

  const canCheckIn = (shift: TodayShift & { shiftStatus?: string }) => {
    const attendance = attendanceRecords.get(shift.applicationId);
    
    // Shift already completed by employer - no actions allowed
    if (shift.shiftStatus === 'completed' || shift.shiftStatus === 'cancelled') {
      return { allowed: false, message: 'Shift is no longer active', minutesUntilWindow: 0 };
    }
    
    // Already checked in - prevent duplicate check-ins
    if (attendance && attendance.check_in_time) {
      return { allowed: false, message: 'Already checked in', minutesUntilWindow: 0 };
    }
    
    // Already completed attendance
    if (attendance && attendance.status === 'completed') {
      return { allowed: false, message: 'Shift completed', minutesUntilWindow: 0 };
    }
    
    // Check if within the 15-minute check-in window
    const windowCheck = canCheckInNow(shift.startTime, shift.shiftDate);
    return {
      allowed: windowCheck.canCheckIn,
      message: windowCheck.message,
      minutesUntilWindow: windowCheck.minutesUntilWindow
    };
  };

  const canCheckOut = (shift: TodayShift & { shiftStatus?: string }) => {
    // Shift already completed by employer - no actions allowed
    if (shift.shiftStatus === 'completed' || shift.shiftStatus === 'cancelled') {
      return false;
    }
    
    const attendance = attendanceRecords.get(shift.applicationId);
    return attendance?.status === 'checked_in';
  };

  const getStatus = (shift: TodayShift) => {
    const attendance = attendanceRecords.get(shift.applicationId);
    return attendance?.status || null;
  };

  if (loading) {
    return (
      <Card className="border-border bg-gradient-to-br from-accent/5 to-cta/5">
        <CardContent className="pt-6">
          <div className="flex items-center justify-center py-8">
            <Loader2 className="w-6 h-6 animate-spin text-accent" />
          </div>
        </CardContent>
      </Card>
    );
  }

  if (todayShifts.length === 0) {
    return (
      <Card className="border-border">
        <CardHeader>
          <CardTitle className="font-display flex items-center gap-2">
            <CalendarCheck className="w-5 h-5 text-accent" />
            Today's Shifts
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-6 text-muted-foreground">
            <CalendarCheck className="w-10 h-10 mx-auto mb-2 opacity-50" />
            <p className="text-sm">No shifts scheduled for today</p>
            <Link to="/worker/shifts">
              <Button variant="link" size="sm" className="mt-2 text-accent">
                Find shifts to apply
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-accent/30 bg-gradient-to-br from-accent/5 via-background to-cta/5 shadow-lg">
      <CardHeader className="pb-2">
        <CardTitle className="font-display flex items-center gap-2">
          <CalendarCheck className="w-5 h-5 text-accent" />
          Today's Shifts
          <Badge className="bg-accent/10 text-accent border-0 ml-auto">
            {todayShifts.length} shift{todayShifts.length > 1 ? 's' : ''}
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {todayShifts.map((shift) => {
          const status = getStatus(shift);
          const isCheckedIn = status === 'checked_in';
          const isCompleted = status === 'completed';

          return (
            <div
              key={shift.applicationId}
              className={cn(
                "p-4 rounded-xl border transition-all",
                isCompleted 
                  ? "bg-success/5 border-success/20" 
                  : isCheckedIn 
                    ? "bg-accent/10 border-accent/30" 
                    : "bg-background border-border"
              )}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-semibold text-foreground truncate">
                      {shift.title}
                    </h3>
                    {isCheckedIn && (
                      <Badge className="bg-accent/10 text-accent border-0 text-xs">
                        <CheckCircle className="w-3 h-3 mr-1" />
                        Working
                      </Badge>
                    )}
                    {isCompleted && (
                      <Badge className="bg-success/10 text-success border-0 text-xs">
                        <CheckCircle className="w-3 h-3 mr-1" />
                        Completed
                      </Badge>
                    )}
                  </div>
                  
                  <div className="flex flex-wrap items-center gap-3 mt-2 text-sm text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      {formatTime(shift.startTime)} - {formatTime(shift.endTime)}
                    </span>
                    <span className="flex items-center gap-1">
                      <DollarSign className="w-3.5 h-3.5 text-success" />
                      <span className="text-success font-medium">${shift.hourlyRate}/hr</span>
                    </span>
                  </div>
                  
                  <div className="flex items-center gap-1 mt-1 text-xs text-muted-foreground">
                    <MapPin className="w-3 h-3 shrink-0" />
                    <span className="truncate">{shift.locationAddress}</span>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-2 mt-4">
                {(() => {
                  const checkInStatus = canCheckIn(shift);
                  if (checkInStatus.allowed) {
                    return (
                      <Button
                        variant="cta"
                        className="flex-1"
                        onClick={() => handleCheckIn(shift)}
                        disabled={actionLoading === shift.applicationId}
                      >
                        {actionLoading === shift.applicationId && locationStatus === 'fetching' ? (
                          <>
                            <Navigation className="w-4 h-4 animate-pulse mr-2" />
                            Getting Location...
                          </>
                        ) : actionLoading === shift.applicationId ? (
                          <Loader2 className="w-4 h-4 animate-spin mr-2" />
                        ) : (
                          <>
                            <LogIn className="w-4 h-4 mr-2" />
                            Check In Now
                          </>
                        )}
                      </Button>
                    );
                  } else if (checkInStatus.minutesUntilWindow > 0) {
                    return (
                      <div className="flex items-center gap-2 text-sm text-muted-foreground flex-1 justify-center py-2">
                        <Clock className="w-4 h-4" />
                        <span>{checkInStatus.message}</span>
                      </div>
                    );
                  }
                  return null;
                })()}
                {canCheckOut(shift) && (
                  <Button
                    variant="default"
                    className="flex-1"
                    onClick={() => handleCheckOut(shift)}
                    disabled={actionLoading === shift.applicationId}
                  >
                    {actionLoading === shift.applicationId && locationStatus === 'fetching' ? (
                      <>
                        <Navigation className="w-4 h-4 animate-pulse mr-2" />
                        Getting Location...
                      </>
                    ) : actionLoading === shift.applicationId ? (
                      <Loader2 className="w-4 h-4 animate-spin mr-2" />
                    ) : (
                      <>
                        <LogOut className="w-4 h-4 mr-2" />
                        Check Out
                      </>
                    )}
                  </Button>
                )}
                {isCompleted && (
                  <div className="flex-1 text-center py-2 text-sm text-success font-medium">
                    ✓ Shift completed
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
};
