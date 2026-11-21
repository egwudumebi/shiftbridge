import { useState, useEffect } from 'react';
import { format, isSameDay, startOfMonth, endOfMonth, eachDayOfInterval, addMonths, subMonths, isToday, isBefore, isAfter } from 'date-fns';
import { Calendar as CalendarIcon, Clock, MapPin, DollarSign, ChevronLeft, ChevronRight, Briefcase, LogIn, LogOut, XCircle, Loader2, CheckCircle, Navigation, AlertTriangle, Ban } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/contexts/AuthContext';
import { apiClient, getApiErrorMessage, unwrapData } from '@/api/client';
import { cn, parseLocalDate, getTodayString, dateOnly, employerDisplayName } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { useGeolocation } from '@/hooks/useGeolocation';
import { validateCheckInLocation, checkLateStatus, formatDistance, canCheckInNow } from '@/lib/geo-utils';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

// Max distance in miles for check-in
const MAX_CHECKIN_DISTANCE_MILES = 0.5;

interface Shift {
  id: string;
  title: string;
  shift_date: string;
  start_time: string;
  end_time: string;
  hourly_rate: number;
  location_address: string;
  location_lat?: number | null;
  location_lng?: number | null;
  status: string;
  employer_name?: string;
}

interface Application {
  id: string;
  status: string;
  shift: Shift;
}

interface AttendanceRecord {
  id: string;
  shift_application_id: string;
  check_in_time: string | null;
  check_out_time: string | null;
  check_in_location_lat: number | null;
  check_in_location_lng: number | null;
  check_out_location_lat: number | null;
  check_out_location_lng: number | null;
  status: string;
  notes: string | null;
}

const Schedule = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const { getCurrentPosition, loading: geoLoading, error: geoError } = useGeolocation();
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [applications, setApplications] = useState<Application[]>([]);
  const [attendanceRecords, setAttendanceRecords] = useState<Map<string, AttendanceRecord>>(new Map());
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [selectedAppToCancel, setSelectedAppToCancel] = useState<Application | null>(null);
  const [locationStatus, setLocationStatus] = useState<'idle' | 'fetching' | 'success' | 'error' | 'too_far'>('idle');
  const [locationErrorMessage, setLocationErrorMessage] = useState<string | null>(null);
  const [expandedShiftId, setExpandedShiftId] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      fetchConfirmedShifts();
    }
  }, [user, currentMonth]);

  const fetchConfirmedShifts = async () => {
    try {
      const start = startOfMonth(currentMonth);
      const end = endOfMonth(currentMonth);
      const startStr = format(start, 'yyyy-MM-dd');
      const endStr = format(end, 'yyyy-MM-dd');

      const data = unwrapData<any[]>(await apiClient.get('/shift-applications', {
        params: { status: 'approved,accepted,confirmed' },
      })) || [];

      const validApplications = data
        .filter((app) => {
          if (!app.shift) return false;
          const shiftDate = dateOnly(app.shift.shift_date);
          return shiftDate >= startStr && shiftDate <= endStr && app.shift.status !== 'cancelled';
        })
        .map((app) => ({
          id: app.id,
          status: app.status,
          shift: {
            ...app.shift,
            shift_date: dateOnly(app.shift.shift_date),
            employer_name: employerDisplayName(app.shift?.employer?.profile),
          },
        })) as Application[];

      setApplications(validApplications);

      const attendanceMap = new Map<string, AttendanceRecord>();
      data.forEach((app) => {
        if (app.attendance) {
          attendanceMap.set(app.id, app.attendance);
        }
      });
      setAttendanceRecords(attendanceMap);
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCheckIn = async (app: Application) => {
    setActionLoading(app.id);
    setLocationStatus('fetching');
    setLocationErrorMessage(null);
    
    try {
      if (app.shift.status === 'completed' || app.shift.status === 'cancelled') {
        toast({
          title: 'Shift No Longer Active',
          description: 'This shift has been completed or cancelled by the employer.',
          variant: 'destructive',
        });
        setActionLoading(null);
        return;
      }

      if (attendanceRecords.get(app.id)?.check_in_time) {
        toast({
          title: 'Already Checked In',
          description: 'You have already checked in for this shift.',
          variant: 'destructive',
        });
        fetchConfirmedShifts();
        setActionLoading(null);
        return;
      }
      
      // Get current location
      let latitude: number | null = null;
      let longitude: number | null = null;
      
      try {
        const position = await getCurrentPosition();
        latitude = position.latitude;
        longitude = position.longitude;
        
        // Validate location is within allowed distance
        const validation = validateCheckInLocation(
          latitude,
          longitude,
          app.shift.location_lat ?? null,
          app.shift.location_lng ?? null,
          MAX_CHECKIN_DISTANCE_MILES
        );
        
        if (!validation.isValid) {
          setLocationStatus('too_far');
          setLocationErrorMessage(validation.message);
          toast({
            title: 'Too Far From Shift Location',
            description: validation.message,
            variant: 'destructive',
          });
          setActionLoading(null);
          return; // Block check-in
        }
        
        setLocationStatus('success');
      } catch (locError) {
        console.warn('Could not get location:', locError);
        setLocationStatus('error');
        
        // If shift has GPS coordinates, require location
        if (app.shift.location_lat && app.shift.location_lng) {
          toast({
            title: 'Location Required',
            description: 'GPS location is required to check in. Please enable location services.',
            variant: 'destructive',
          });
          setActionLoading(null);
          return;
        }
        
        // No GPS on shift - allow check-in without location
        toast({
          title: 'Location Not Available',
          description: 'Check-in will proceed without location verification.',
          variant: 'destructive',
        });
      }

      // Check for late check-in
      const checkInTime = new Date();
      const lateStatus = checkLateStatus(
        checkInTime,
        app.shift.start_time,
        app.shift.shift_date
      );
      
      let notes = null;
      if (lateStatus.isLate) {
        notes = `Late check-in: ${lateStatus.minutesLate} minutes late`;
      }

      await apiClient.post('/attendance/check-in', {
        shift_application_id: app.id,
        check_in_location_lat: latitude,
        check_in_location_lng: longitude,
        notes,
      });

      if (lateStatus.isLate) {
        toast({
          title: 'Checked In (Late)',
          description: `You checked in ${lateStatus.minutesLate} minutes late. This may affect your reliability score.`,
          variant: 'destructive',
        });
      } else {
        toast({
          title: 'Checked In!',
          description: latitude 
            ? `You've checked in to ${app.shift.title} with location verified.`
            : `You've checked in to ${app.shift.title}.`,
        });
      }
      
      fetchConfirmedShifts();
    } catch (error: any) {
      console.error('Check-in error:', error);
      toast({
        title: 'Check-in Failed',
        description: getApiErrorMessage(error) || error.message || 'Failed to check in',
        variant: 'destructive',
      });
    } finally {
      setActionLoading(null);
      setTimeout(() => {
        setLocationStatus('idle');
        setLocationErrorMessage(null);
      }, 3000);
    }
  };

  const handleCheckOut = async (app: Application) => {
    setActionLoading(app.id);
    setLocationStatus('fetching');
    
    try {
      const attendance = attendanceRecords.get(app.id);
      if (!attendance) {
        toast({
          title: 'Error',
          description: 'You must check in first',
          variant: 'destructive',
        });
        return;
      }
      
      // Get current location
      let latitude: number | null = null;
      let longitude: number | null = null;
      
      try {
        const position = await getCurrentPosition();
        latitude = position.latitude;
        longitude = position.longitude;
        setLocationStatus('success');
      } catch (locError) {
        console.warn('Could not get location:', locError);
        setLocationStatus('error');
        toast({
          title: 'Location Not Available',
          description: 'Check-out will proceed without location.',
          variant: 'destructive',
        });
      }
      
      await apiClient.post('/attendance/check-out', {
        shift_application_id: app.id,
        check_out_location_lat: latitude,
        check_out_location_lng: longitude,
      });

      toast({
        title: 'Checked Out!',
        description: latitude 
          ? 'Shift completed with location recorded. Great work!'
          : 'Shift completed. Great work!',
      });
      
      fetchConfirmedShifts();
    } catch (error: any) {
      console.error('Check-out error:', error);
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

  const handleCancelShift = async () => {
    if (!selectedAppToCancel) return;
    
    setActionLoading(selectedAppToCancel.id);
    try {
      await apiClient.post(`/shift-applications/${selectedAppToCancel.id}/status`, {
        status: 'cancelled',
      });
      
      toast({
        title: 'Shift Cancelled',
        description: 'The employer has been notified.',
      });
      
      fetchConfirmedShifts();
    } catch (error: any) {
      console.error('Cancel error:', error);
      toast({
        title: 'Cancel Failed',
        description: error.message || 'Failed to cancel shift',
        variant: 'destructive',
      });
    } finally {
      setActionLoading(null);
      setCancelDialogOpen(false);
      setSelectedAppToCancel(null);
    }
  };

  const daysInMonth = eachDayOfInterval({
    start: startOfMonth(currentMonth),
    end: endOfMonth(currentMonth),
  });

  const getShiftsForDate = (date: Date) => {
    return applications.filter(app => {
      // Parse shift date as local date to avoid timezone issues
      const shiftDate = parseLocalDate(app.shift.shift_date);
      return isSameDay(shiftDate, date);
    });
  };

  const hasShift = (date: Date) => {
    return getShiftsForDate(date).length > 0;
  };

  const selectedDateShifts = selectedDate ? getShiftsForDate(selectedDate) : [];

  const todayStr = getTodayString();
  const upcomingShifts = applications
    .filter(app => app.shift.shift_date >= todayStr)
    .sort((a, b) => a.shift.shift_date.localeCompare(b.shift.shift_date))
    .slice(0, 5);

  const firstDayOfMonth = startOfMonth(currentMonth);
  const startingDayOffset = firstDayOfMonth.getDay();

  const canCheckIn = (app: Application) => {
    const attendance = attendanceRecords.get(app.id);
    
    // Shift already completed by employer - no actions allowed
    if (app.shift.status === 'completed' || app.shift.status === 'cancelled') {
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
    const windowCheck = canCheckInNow(app.shift.start_time, app.shift.shift_date);
    return {
      allowed: windowCheck.canCheckIn,
      message: windowCheck.message,
      minutesUntilWindow: windowCheck.minutesUntilWindow
    };
  };

  const canCheckOut = (app: Application) => {
    // Shift already completed by employer - no actions allowed
    if (app.shift.status === 'completed' || app.shift.status === 'cancelled') {
      return false;
    }
    
    const attendance = attendanceRecords.get(app.id);
    return attendance?.status === 'checked_in';
  };

  const canCancel = (app: Application) => {
    const shiftDate = parseLocalDate(app.shift.shift_date);
    const attendance = attendanceRecords.get(app.id);
    // Can cancel if shift is in the future and not checked in
    return isAfter(shiftDate, new Date()) && (!attendance || attendance.status === 'pending');
  };

  const getAttendanceStatus = (app: Application) => {
    const attendance = attendanceRecords.get(app.id);
    if (!attendance) return null;
    return attendance.status;
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="font-display text-2xl lg:text-3xl font-bold text-foreground">
            My Schedule
          </h1>
          <p className="text-muted-foreground mt-1">
            View your upcoming confirmed shifts and manage attendance
          </p>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Calendar */}
          <div className="lg:col-span-2">
            <Card className="border-border">
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="font-display">
                  {format(currentMonth, 'MMMM yyyy')}
                </CardTitle>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
                  >
                    <ChevronRight className="w-4 h-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {/* Day Headers */}
                <div className="grid grid-cols-7 gap-1 mb-2">
                  {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
                    <div
                      key={day}
                      className="text-center text-sm font-medium text-muted-foreground py-2"
                    >
                      {day}
                    </div>
                  ))}
                </div>

                {/* Calendar Grid */}
                <div className="grid grid-cols-7 gap-1">
                  {/* Empty cells for offset */}
                  {Array.from({ length: startingDayOffset }).map((_, index) => (
                    <div key={`empty-${index}`} className="aspect-square" />
                  ))}

                  {/* Day cells */}
                  {daysInMonth.map((day) => {
                    const shiftsOnDay = getShiftsForDate(day);
                    const isTodayDate = isSameDay(day, new Date());
                    const isSelected = selectedDate && isSameDay(day, selectedDate);

                    return (
                      <button
                        key={day.toISOString()}
                        onClick={() => setSelectedDate(day)}
                        className={cn(
                          'aspect-square rounded-xl flex flex-col items-center justify-center transition-colors relative',
                          isTodayDate && 'ring-2 ring-accent',
                          isSelected && 'bg-accent text-accent-foreground',
                          !isSelected && hasShift(day) && 'bg-success/10 hover:bg-success/20',
                          !isSelected && !hasShift(day) && 'hover:bg-secondary'
                        )}
                      >
                        <span className={cn(
                          'text-sm font-medium',
                          isSelected ? 'text-accent-foreground' : 'text-foreground'
                        )}>
                          {format(day, 'd')}
                        </span>
                        {shiftsOnDay.length > 0 && (
                          <div className={cn(
                            'w-1.5 h-1.5 rounded-full mt-0.5',
                            isSelected ? 'bg-accent-foreground' : 'bg-success'
                          )} />
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Legend */}
                <div className="flex items-center gap-4 mt-4 pt-4 border-t border-border">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-success" />
                    <span className="text-sm text-muted-foreground">Shift Scheduled</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full ring-2 ring-accent" />
                    <span className="text-sm text-muted-foreground">Today</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Selected Date Details */}
            {selectedDate && (
              <Card className="border-border mt-4">
                <CardHeader>
                  <CardTitle className="font-display">
                    {format(selectedDate, 'EEEE, MMMM d, yyyy')}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {selectedDateShifts.length > 0 ? (
                    <div className="space-y-3">
                      {selectedDateShifts.map((app) => {
                        const attendanceStatus = getAttendanceStatus(app);
                        const attendance = attendanceRecords.get(app.id);
                        const hasCheckInLocation = attendance?.check_in_location_lat != null;
                        const hasCheckOutLocation = attendance?.check_out_location_lat != null;
                        
                        return (
                          <div
                            key={app.id}
                            className="p-4 rounded-xl bg-secondary/50"
                          >
                            <div className="flex items-start justify-between">
                              <div className="flex-1">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <h3 className="font-semibold text-foreground">
                                    {app.shift.title}
                                  </h3>
                                  {attendanceStatus === 'checked_in' && (
                                    <Badge className="bg-success/10 text-success border-0">
                                      <CheckCircle className="w-3 h-3 mr-1" />
                                      Checked In
                                    </Badge>
                                  )}
                                  {attendanceStatus === 'completed' && (
                                    <Badge className="bg-accent/10 text-accent border-0">
                                      <CheckCircle className="w-3 h-3 mr-1" />
                                      Completed
                                    </Badge>
                                  )}
                                  {attendanceStatus === 'no_show' && (
                                    <Badge className="bg-destructive/10 text-destructive border-0">
                                      <AlertTriangle className="w-3 h-3 mr-1" />
                                      No Show
                                    </Badge>
                                  )}
                                </div>
                                <div className="flex flex-wrap items-center gap-3 mt-2 text-sm text-muted-foreground">
                                  <span className="flex items-center gap-1">
                                    <Clock className="w-4 h-4" />
                                    {app.shift.start_time} - {app.shift.end_time}
                                  </span>
                                  <span className="flex items-center gap-1">
                                    <MapPin className="w-4 h-4" />
                                    {app.shift.location_address}
                                  </span>
                                </div>
                                
                                {/* Location status indicators */}
                                {attendance && (attendanceStatus === 'checked_in' || attendanceStatus === 'completed') && (
                                  <div className="flex flex-wrap items-center gap-3 mt-2 text-xs">
                                    <span className={cn(
                                      "flex items-center gap-1",
                                      hasCheckInLocation ? "text-success" : "text-warning"
                                    )}>
                                      <Navigation className="w-3 h-3" />
                                      Check-in: {hasCheckInLocation ? 'Location recorded' : 'No location'}
                                    </span>
                                    {attendanceStatus === 'completed' && (
                                      <span className={cn(
                                        "flex items-center gap-1",
                                        hasCheckOutLocation ? "text-success" : "text-warning"
                                      )}>
                                        <Navigation className="w-3 h-3" />
                                        Check-out: {hasCheckOutLocation ? 'Location recorded' : 'No location'}
                                      </span>
                                    )}
                                  </div>
                                )}
                              </div>
                              <div className="text-right">
                                <span className="font-display font-bold text-accent">
                                  ${app.shift.hourly_rate}/hr
                                </span>
                              </div>
                            </div>
                            
                            {/* Action buttons */}
                            <div className="flex flex-wrap gap-2 mt-4">
                              {(() => {
                                const checkInStatus = canCheckIn(app);
                                if (checkInStatus.allowed) {
                                  return (
                                    <Button
                                      size="sm"
                                      variant="cta"
                                      onClick={() => handleCheckIn(app)}
                                      disabled={actionLoading === app.id}
                                    >
                                      {actionLoading === app.id && locationStatus === 'fetching' ? (
                                        <>
                                          <Navigation className="w-4 h-4 animate-pulse mr-1" />
                                          Getting Location...
                                        </>
                                      ) : actionLoading === app.id ? (
                                        <Loader2 className="w-4 h-4 animate-spin mr-1" />
                                      ) : (
                                        <>
                                          <LogIn className="w-4 h-4 mr-1" />
                                          Check In
                                        </>
                                      )}
                                    </Button>
                                  );
                                } else if (checkInStatus.minutesUntilWindow > 0) {
                                  return (
                                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                      <Clock className="w-4 h-4" />
                                      <span>{checkInStatus.message}</span>
                                    </div>
                                  );
                                }
                                return null;
                              })()}
                              {canCheckOut(app) && (
                                <Button
                                  size="sm"
                                  variant="default"
                                  onClick={() => handleCheckOut(app)}
                                  disabled={actionLoading === app.id}
                                >
                                  {actionLoading === app.id && locationStatus === 'fetching' ? (
                                    <>
                                      <Navigation className="w-4 h-4 animate-pulse mr-1" />
                                      Getting Location...
                                    </>
                                  ) : actionLoading === app.id ? (
                                    <Loader2 className="w-4 h-4 animate-spin mr-1" />
                                  ) : (
                                    <>
                                      <LogOut className="w-4 h-4 mr-1" />
                                      Check Out
                                    </>
                                  )}
                                </Button>
                              )}
                              {canCancel(app) && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="text-destructive hover:bg-destructive/10"
                                  onClick={() => {
                                    setSelectedAppToCancel(app);
                                    setCancelDialogOpen(true);
                                  }}
                                  disabled={actionLoading === app.id}
                                >
                                  <XCircle className="w-4 h-4 mr-1" />
                                  Cancel
                                </Button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="text-center py-8 text-muted-foreground">
                      <CalendarIcon className="w-12 h-12 mx-auto mb-3 opacity-50" />
                      <p>No shifts scheduled for this day</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}
          </div>

          {/* Upcoming Shifts Sidebar */}
          <div>
            <Card className="border-border">
              <CardHeader>
                <CardTitle className="font-display flex items-center gap-2">
                  <Briefcase className="w-5 h-5 text-accent" />
                  Upcoming Shifts
                </CardTitle>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <div className="space-y-3">
                    {[1, 2, 3].map((i) => (
                      <div key={i} className="h-20 bg-secondary/50 rounded-xl animate-pulse" />
                    ))}
                  </div>
                ) : upcomingShifts.length > 0 ? (
                  <div className="space-y-3">
                    {upcomingShifts.map((app) => {
                      const isExpanded = expandedShiftId === app.id;
                      const attendanceStatus = getAttendanceStatus(app);
                      const attendance = attendanceRecords.get(app.id);
                      const hasCheckInLocation = attendance?.check_in_location_lat != null;
                      const hasCheckOutLocation = attendance?.check_out_location_lat != null;
                      const isShiftToday = isSameDay(new Date(app.shift.shift_date), new Date());
                      
                      return (
                        <div
                          key={app.id}
                          className={cn(
                            "rounded-xl bg-secondary/50 transition-all cursor-pointer overflow-hidden",
                            isExpanded ? "ring-2 ring-accent" : "hover:bg-secondary"
                          )}
                        >
                          {/* Collapsed header - always visible */}
                          <div
                            className="p-3"
                            onClick={() => setExpandedShiftId(isExpanded ? null : app.id)}
                          >
                            <div className="flex items-start justify-between">
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2">
                                  <p className="font-medium text-foreground text-sm truncate">
                                    {app.shift.title}
                                  </p>
                                  {isShiftToday && (
                                    <Badge className="bg-accent/10 text-accent border-0 text-xs shrink-0">
                                      Today
                                    </Badge>
                                  )}
                                </div>
                                <div className="flex items-center gap-2 mt-1 text-xs text-muted-foreground">
                                  <CalendarIcon className="w-3 h-3" />
                                  {format(new Date(app.shift.shift_date), 'MMM d')}
                                  <Clock className="w-3 h-3 ml-1" />
                                  {app.shift.start_time}
                                </div>
                              </div>
                              <ChevronRight className={cn(
                                "w-4 h-4 text-muted-foreground transition-transform shrink-0",
                                isExpanded && "rotate-90"
                              )} />
                            </div>
                            
                            {/* Status badges */}
                            {attendanceStatus && (
                              <div className="mt-2">
                                {attendanceStatus === 'checked_in' && (
                                  <Badge className="bg-success/10 text-success border-0 text-xs">
                                    <CheckCircle className="w-3 h-3 mr-1" />
                                    Checked In
                                  </Badge>
                                )}
                                {attendanceStatus === 'completed' && (
                                  <Badge className="bg-accent/10 text-accent border-0 text-xs">
                                    <CheckCircle className="w-3 h-3 mr-1" />
                                    Completed
                                  </Badge>
                                )}
                                {attendanceStatus === 'no_show' && (
                                  <Badge className="bg-destructive/10 text-destructive border-0 text-xs">
                                    <AlertTriangle className="w-3 h-3 mr-1" />
                                    No Show
                                  </Badge>
                                )}
                              </div>
                            )}
                          </div>
                          
                          {/* Expanded details */}
                          {isExpanded && (
                            <div className="px-3 pb-3 border-t border-border/50 pt-3 space-y-3">
                              {/* Full details */}
                              <div className="space-y-2 text-xs">
                                <div className="flex items-center gap-2 text-muted-foreground">
                                  <MapPin className="w-3 h-3 shrink-0" />
                                  <span className="truncate">{app.shift.location_address}</span>
                                </div>
                                <div className="flex items-center gap-2 text-muted-foreground">
                                  <Clock className="w-3 h-3 shrink-0" />
                                  <span>{app.shift.start_time} - {app.shift.end_time}</span>
                                </div>
                                <div className="flex items-center gap-2">
                                  <DollarSign className="w-3 h-3 text-success shrink-0" />
                                  <span className="font-medium text-success">
                                    ${app.shift.hourly_rate}/hr
                                  </span>
                                </div>
                              </div>
                              
                              {/* Location status indicators */}
                              {attendance && (attendanceStatus === 'checked_in' || attendanceStatus === 'completed') && (
                                <div className="flex flex-wrap items-center gap-2 text-xs">
                                  <span className={cn(
                                    "flex items-center gap-1",
                                    hasCheckInLocation ? "text-success" : "text-warning"
                                  )}>
                                    <Navigation className="w-3 h-3" />
                                    {hasCheckInLocation ? 'Location verified' : 'No location'}
                                  </span>
                                </div>
                              )}
                              
                              {/* Action buttons */}
                              <div className="flex flex-wrap gap-2 pt-1">
                                {canCheckIn(app) && (
                                  <Button
                                    size="sm"
                                    variant="cta"
                                    className="flex-1"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleCheckIn(app);
                                    }}
                                    disabled={actionLoading === app.id}
                                  >
                                    {actionLoading === app.id && locationStatus === 'fetching' ? (
                                      <>
                                        <Navigation className="w-4 h-4 animate-pulse mr-1" />
                                        Getting Location...
                                      </>
                                    ) : actionLoading === app.id ? (
                                      <Loader2 className="w-4 h-4 animate-spin mr-1" />
                                    ) : (
                                      <>
                                        <LogIn className="w-4 h-4 mr-1" />
                                        Check In
                                      </>
                                    )}
                                  </Button>
                                )}
                                {canCheckOut(app) && (
                                  <Button
                                    size="sm"
                                    variant="default"
                                    className="flex-1"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleCheckOut(app);
                                    }}
                                    disabled={actionLoading === app.id}
                                  >
                                    {actionLoading === app.id && locationStatus === 'fetching' ? (
                                      <>
                                        <Navigation className="w-4 h-4 animate-pulse mr-1" />
                                        Getting Location...
                                      </>
                                    ) : actionLoading === app.id ? (
                                      <Loader2 className="w-4 h-4 animate-spin mr-1" />
                                    ) : (
                                      <>
                                        <LogOut className="w-4 h-4 mr-1" />
                                        Check Out
                                      </>
                                    )}
                                  </Button>
                                )}
                                {canCancel(app) && (
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    className="text-destructive hover:bg-destructive/10"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setSelectedAppToCancel(app);
                                      setCancelDialogOpen(true);
                                    }}
                                    disabled={actionLoading === app.id}
                                  >
                                    <XCircle className="w-4 h-4 mr-1" />
                                    Cancel
                                  </Button>
                                )}
                                {!canCheckIn(app) && !canCheckOut(app) && !canCancel(app) && attendanceStatus !== 'completed' && (
                                  <p className="text-xs text-muted-foreground italic">
                                    {isShiftToday ? 'Actions available during shift hours' : 'Check-in available on shift day'}
                                  </p>
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    <Briefcase className="w-10 h-10 mx-auto mb-2 opacity-50" />
                    <p className="text-sm">No upcoming shifts</p>
                    <Button variant="link" className="mt-2 text-accent">
                      Find Shifts
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Stats Card */}
            <Card className="border-border mt-4">
              <CardHeader>
                <CardTitle className="font-display text-base">This Month</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">Total Shifts</span>
                  <span className="font-display font-bold text-foreground">
                    {applications.length}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">Est. Earnings</span>
                  <span className="font-display font-bold text-success">
                    ${applications.reduce((sum, app) => {
                      const attendance = attendanceRecords.get(app.id);
                      let hours: number;
                      
                      // Use actual hours from attendance if completed
                      if (attendance?.check_in_time && attendance?.check_out_time) {
                        const checkIn = new Date(attendance.check_in_time);
                        const checkOut = new Date(attendance.check_out_time);
                        hours = (checkOut.getTime() - checkIn.getTime()) / (1000 * 60 * 60);
                      } else {
                        // Fall back to scheduled hours
                        const [startH, startM] = app.shift.start_time.split(':').map(Number);
                        const [endH, endM] = app.shift.end_time.split(':').map(Number);
                        const startMinutes = startH * 60 + startM;
                        let endMinutes = endH * 60 + endM;
                        if (endMinutes < startMinutes) endMinutes += 24 * 60; // Handle overnight
                        hours = (endMinutes - startMinutes) / 60;
                      }
                      
                      return sum + (app.shift.hourly_rate * hours);
                    }, 0).toFixed(2)}
                  </span>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* Cancel Confirmation Dialog */}
      <AlertDialog open={cancelDialogOpen} onOpenChange={setCancelDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancel Shift?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to cancel this shift? The employer will be notified and this may affect your reliability score.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep Shift</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleCancelShift}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {actionLoading ? (
                <Loader2 className="w-4 h-4 animate-spin mr-2" />
              ) : null}
              Cancel Shift
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </DashboardLayout>
  );
};

export default Schedule;