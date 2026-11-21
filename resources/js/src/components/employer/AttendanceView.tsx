import { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { 
  Clock, 
  MapPin, 
  Navigation, 
  CheckCircle, 
  AlertTriangle, 
  XCircle,
  User,
  Loader2,
  Filter
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { apiClient, unwrapData } from '@/api/client';
import { useAuth } from '@/contexts/AuthContext';
import { cn } from '@/lib/utils';

interface AttendanceRecord {
  id: string;
  shift_id: string;
  worker_id: string;
  shift_application_id: string;
  check_in_time: string | null;
  check_out_time: string | null;
  check_in_location_lat: number | null;
  check_in_location_lng: number | null;
  check_out_location_lat: number | null;
  check_out_location_lng: number | null;
  status: string;
  notes: string | null;
  created_at: string;
  shift?: {
    id: string;
    title: string;
    shift_date: string;
    start_time: string;
    end_time: string;
    location_address: string;
    location_lat: number | null;
    location_lng: number | null;
  };
  worker_profile?: {
    first_name: string;
    last_name: string;
    avatar_url: string | null;
  };
}

interface AttendanceViewProps {
  shiftId?: string;
}

const calculateDistance = (lat1: number, lng1: number, lat2: number, lng2: number): number => {
  const R = 3959; // Earth's radius in miles
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a = 
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

const isLateCheckIn = (checkInTime: string | null, shiftStartTime: string, shiftDate: string): boolean => {
  if (!checkInTime) return false;
  
  const checkIn = new Date(checkInTime);
  const [hours, minutes] = shiftStartTime.split(':').map(Number);
  
  // Parse shift date as local date to avoid UTC conversion issues
  const [year, month, day] = shiftDate.split('-').map(Number);
  const shiftStart = new Date(year, month - 1, day, hours, minutes, 0, 0);
  
  // 5-minute grace period - only late if checked in AFTER grace period ends
  const graceEndTime = new Date(shiftStart.getTime() + 5 * 60 * 1000);
  
  // Early check-ins (before shift start) are never late
  return checkIn > graceEndTime;
};

const getLateMinutes = (checkInTime: string, shiftStartTime: string, shiftDate: string): number => {
  const checkIn = new Date(checkInTime);
  const [hours, minutes] = shiftStartTime.split(':').map(Number);
  
  // Parse shift date as local date to avoid UTC conversion issues
  const [year, month, day] = shiftDate.split('-').map(Number);
  const shiftStart = new Date(year, month - 1, day, hours, minutes, 0, 0);
  
  const diff = Math.round((checkIn.getTime() - shiftStart.getTime()) / (60 * 1000));
  // Only return positive values for late check-ins
  return diff > 0 ? diff : 0;
};

export const AttendanceView = ({ shiftId }: AttendanceViewProps) => {
  const { user } = useAuth();
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>('all');

  useEffect(() => {
    if (user) {
      fetchAttendance();
    }
  }, [user, shiftId, filter]);

  const fetchAttendance = async () => {
    try {
      const params: Record<string, string> = {};
      if (shiftId) params.shift_id = shiftId;
      const data = unwrapData<AttendanceRecord[]>(await apiClient.get('/attendance', { params })) || [];
      const filtered = filter === 'all' ? data : data.filter((r) => r.status === filter);
      setRecords(filtered);
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (record: AttendanceRecord) => {
    const isLate = record.shift && record.check_in_time && isLateCheckIn(
      record.check_in_time, 
      record.shift.start_time, 
      record.shift.shift_date
    );

    switch (record.status) {
      case 'checked_in':
        return (
          <div className="flex gap-1">
            <Badge className="bg-success/10 text-success border-0">
              <CheckCircle className="w-3 h-3 mr-1" />
              Checked In
            </Badge>
            {isLate && (
              <Badge className="bg-warning/10 text-warning border-0">
                <AlertTriangle className="w-3 h-3 mr-1" />
                Late
              </Badge>
            )}
          </div>
        );
      case 'completed':
        return (
          <div className="flex gap-1">
            <Badge className="bg-accent/10 text-accent border-0">
              <CheckCircle className="w-3 h-3 mr-1" />
              Completed
            </Badge>
            {isLate && (
              <Badge className="bg-warning/10 text-warning border-0">
                <AlertTriangle className="w-3 h-3 mr-1" />
                Late Check-in
              </Badge>
            )}
          </div>
        );
      case 'no_show':
        return (
          <Badge className="bg-destructive/10 text-destructive border-0">
            <XCircle className="w-3 h-3 mr-1" />
            No Show
          </Badge>
        );
      case 'pending':
        return (
          <Badge className="bg-muted text-muted-foreground border-0">
            <Clock className="w-3 h-3 mr-1" />
            Pending
          </Badge>
        );
      default:
        return (
          <Badge variant="outline">{record.status}</Badge>
        );
    }
  };

  const getLocationDistance = (record: AttendanceRecord): { distance: number; isValid: boolean } | null => {
    if (!record.shift?.location_lat || !record.shift?.location_lng) return null;
    if (!record.check_in_location_lat || !record.check_in_location_lng) return null;

    const distance = calculateDistance(
      record.check_in_location_lat,
      record.check_in_location_lng,
      record.shift.location_lat,
      record.shift.location_lng
    );

    return {
      distance,
      isValid: distance <= 0.5 // Within 0.5 miles
    };
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-8 h-8 animate-spin text-accent" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Filter */}
      <div className="flex items-center gap-4">
        <Filter className="w-4 h-4 text-muted-foreground" />
        <Select value={filter} onValueChange={setFilter}>
          <SelectTrigger className="w-48">
            <SelectValue placeholder="Filter by status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Records</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="checked_in">Checked In</SelectItem>
            <SelectItem value="completed">Completed</SelectItem>
            <SelectItem value="no_show">No Show</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Records */}
      {records.length === 0 ? (
        <Card className="border-border">
          <CardContent className="py-12 text-center">
            <Clock className="w-12 h-12 mx-auto mb-4 text-muted-foreground opacity-50" />
            <p className="text-muted-foreground">No attendance records found</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {records.map((record) => {
            const locationInfo = getLocationDistance(record);
            const isLate = record.shift && record.check_in_time && isLateCheckIn(
              record.check_in_time,
              record.shift.start_time,
              record.shift.shift_date
            );
            const lateMinutes = isLate && record.check_in_time && record.shift
              ? getLateMinutes(record.check_in_time, record.shift.start_time, record.shift.shift_date)
              : 0;

            return (
              <Card key={record.id} className="border-border">
                <CardContent className="p-4">
                  <div className="flex flex-col lg:flex-row lg:items-start gap-4">
                    {/* Worker info */}
                    <div className="flex items-center gap-3 min-w-[200px]">
                      <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center">
                        {record.worker_profile?.avatar_url ? (
                          <img 
                            src={record.worker_profile.avatar_url} 
                            alt="" 
                            className="w-10 h-10 rounded-full object-cover"
                          />
                        ) : (
                          <User className="w-5 h-5 text-muted-foreground" />
                        )}
                      </div>
                      <div>
                        <p className="font-medium text-foreground">
                          {record.worker_profile 
                            ? `${record.worker_profile.first_name} ${record.worker_profile.last_name}`
                            : 'Unknown Worker'}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {record.shift?.title}
                        </p>
                      </div>
                    </div>

                    {/* Shift info */}
                    <div className="flex-1 space-y-2">
                      <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Clock className="w-4 h-4" />
                          {record.shift?.shift_date && format(new Date(record.shift.shift_date), 'MMM d, yyyy')}
                        </span>
                        <span className="flex items-center gap-1">
                          {record.shift?.start_time} - {record.shift?.end_time}
                        </span>
                        <span className="flex items-center gap-1">
                          <MapPin className="w-4 h-4" />
                          {record.shift?.location_address}
                        </span>
                      </div>

                      {/* Check-in/out times */}
                      <div className="flex flex-wrap gap-4 text-sm">
                        {record.check_in_time && (
                          <span className={cn(
                            "flex items-center gap-1",
                            isLate ? "text-warning" : "text-success"
                          )}>
                            <CheckCircle className="w-4 h-4" />
                            In: {format(new Date(record.check_in_time), 'h:mm a')}
                            {isLate && lateMinutes > 0 && (
                              <span className="text-warning">
                                ({lateMinutes} min late)
                              </span>
                            )}
                          </span>
                        )}
                        {record.check_out_time && (
                          <span className="flex items-center gap-1 text-success">
                            <CheckCircle className="w-4 h-4" />
                            Out: {format(new Date(record.check_out_time), 'h:mm a')}
                          </span>
                        )}
                      </div>

                      {/* Location verification */}
                      {locationInfo && (
                        <div className={cn(
                          "flex items-center gap-1 text-xs",
                          locationInfo.isValid ? "text-success" : "text-warning"
                        )}>
                          <Navigation className="w-3 h-3" />
                          Check-in location: {locationInfo.distance.toFixed(2)} miles from shift
                          {locationInfo.isValid 
                            ? ' ✓ Verified' 
                            : ' ⚠ Outside expected range'}
                        </div>
                      )}
                      {!locationInfo && record.check_in_time && !record.check_in_location_lat && (
                        <div className="flex items-center gap-1 text-xs text-warning">
                          <AlertTriangle className="w-3 h-3" />
                          No location data recorded
                        </div>
                      )}
                    </div>

                    {/* Status */}
                    <div className="flex-shrink-0">
                      {getStatusBadge(record)}
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};
