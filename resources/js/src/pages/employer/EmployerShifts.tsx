import { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  Plus, 
  Calendar, 
  Clock, 
  MapPin, 
  Users,
  Zap,
  MoreVertical,
  Eye,
  Edit,
  XCircle,
  Loader2,
  Radio,
  Filter,
  X
} from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { apiClient, getApiErrorMessage, unwrapData } from '@/api/client';
import { dateOnly } from '@/lib/utils';

interface Shift {
  id: string;
  title: string;
  description: string | null;
  location_address: string;
  shift_date: string;
  start_time: string;
  end_time: string;
  hourly_rate: number;
  spots_available: number;
  spots_filled: number;
  status: string;
  is_urgent: boolean;
  created_at: string;
}

type DateFilter = 'all' | 'upcoming' | 'past' | 'today';
type StatusFilter = 'all' | 'open' | 'filled' | 'in_progress' | 'completed' | 'cancelled';

const EmployerShifts = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [dateFilter, setDateFilter] = useState<DateFilter>('all');
  const [urgentOnly, setUrgentOnly] = useState(false);

  const fetchShifts = async () => {
    if (!user) return;
    
    try {
      const data = unwrapData<Shift[]>(await apiClient.get('/shifts')) || [];
      setShifts(data.map((shift) => ({ ...shift, shift_date: dateOnly(shift.shift_date) })));
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchShifts();
  }, [user]);

  // Helper to get local date string (YYYY-MM-DD) from Date object
  const getLocalDateString = (date: Date): string => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const filteredShifts = useMemo(() => {
    const todayStr = getLocalDateString(new Date());

    return shifts.filter((shift) => {
      // Status filter
      if (statusFilter !== 'all' && shift.status !== statusFilter) {
        return false;
      }

      // Date filter - compare date strings directly to avoid timezone issues
      const shiftDateStr = shift.shift_date; // Already in YYYY-MM-DD format

      if (dateFilter === 'upcoming' && shiftDateStr < todayStr) {
        return false;
      }
      if (dateFilter === 'past' && shiftDateStr >= todayStr) {
        return false;
      }
      if (dateFilter === 'today' && shiftDateStr !== todayStr) {
        return false;
      }

      // Urgent filter
      if (urgentOnly && !shift.is_urgent) {
        return false;
      }

      return true;
    });
  }, [shifts, statusFilter, dateFilter, urgentOnly]);

  const hasActiveFilters = statusFilter !== 'all' || dateFilter !== 'all' || urgentOnly;

  const clearFilters = () => {
    setStatusFilter('all');
    setDateFilter('all');
    setUrgentOnly(false);
  };

  const handleCancelShift = async (shiftId: string) => {
    try {
      await apiClient.put(`/shifts/${shiftId}`, { status: 'cancelled' });

      toast({
        title: 'Shift cancelled',
        description: 'The shift has been cancelled. Assigned workers will be notified.',
      });

      fetchShifts();
    } catch (error) {
      console.error('Error:', error);
      toast({
        title: 'Error',
        description: getApiErrorMessage(error) || 'Failed to cancel shift.',
        variant: 'destructive',
      });
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'open':
        return 'bg-success/10 text-success';
      case 'filled':
        return 'bg-accent/10 text-accent';
      case 'in_progress':
        return 'bg-cta/10 text-cta';
      case 'completed':
        return 'bg-muted text-muted-foreground';
      case 'cancelled':
        return 'bg-destructive/10 text-destructive';
      default:
        return 'bg-secondary text-secondary-foreground';
    }
  };

  const formatDate = (dateStr: string) => {
    // Parse the date string as local date to avoid timezone shift
    const [year, month, day] = dateStr.split('-').map(Number);
    const date = new Date(year, month - 1, day);
    return date.toLocaleDateString('en-US', { 
      weekday: 'short', 
      month: 'short', 
      day: 'numeric' 
    });
  };

  const formatTime = (timeStr: string) => {
    const [hours, minutes] = timeStr.split(':');
    const hour = parseInt(hours);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const hour12 = hour % 12 || 12;
    return `${hour12}:${minutes} ${ampm}`;
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl lg:text-3xl font-bold text-foreground">
              My Shifts
            </h1>
            <p className="text-muted-foreground mt-1">
              {filteredShifts.length} of {shifts.length} shifts
            </p>
          </div>
          <Link to="/employer/post-shift">
            <Button variant="cta">
              <Plus className="w-4 h-4 mr-2" />
              Post New Shift
            </Button>
          </Link>
        </div>

        {/* Filters */}
        <Card className="border-border">
          <CardContent className="p-4">
            <div className="flex flex-col lg:flex-row lg:items-center gap-4">
              <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                <Filter className="w-4 h-4" />
                Filters
              </div>
              
              <div className="flex flex-wrap items-center gap-3">
                {/* Status Filter */}
                <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as StatusFilter)}>
                  <SelectTrigger className="w-[140px]">
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="open">Open</SelectItem>
                    <SelectItem value="filled">Filled</SelectItem>
                    <SelectItem value="in_progress">In Progress</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                    <SelectItem value="cancelled">Cancelled</SelectItem>
                  </SelectContent>
                </Select>

                {/* Date Filter */}
                <ToggleGroup 
                  type="single" 
                  value={dateFilter} 
                  onValueChange={(v) => v && setDateFilter(v as DateFilter)}
                  className="bg-secondary rounded-md"
                >
                  <ToggleGroupItem value="all" className="text-xs px-3">All</ToggleGroupItem>
                  <ToggleGroupItem value="today" className="text-xs px-3">Today</ToggleGroupItem>
                  <ToggleGroupItem value="upcoming" className="text-xs px-3">Upcoming</ToggleGroupItem>
                  <ToggleGroupItem value="past" className="text-xs px-3">Past</ToggleGroupItem>
                </ToggleGroup>

                {/* Urgent Toggle */}
                <Button
                  variant={urgentOnly ? "default" : "outline"}
                  size="sm"
                  onClick={() => setUrgentOnly(!urgentOnly)}
                  className={urgentOnly ? "bg-cta hover:bg-cta/90" : ""}
                >
                  <Zap className="w-3 h-3 mr-1" />
                  Urgent Only
                </Button>

                {/* Clear Filters */}
                {hasActiveFilters && (
                  <Button variant="ghost" size="sm" onClick={clearFilters}>
                    <X className="w-3 h-3 mr-1" />
                    Clear
                  </Button>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Shifts List */}
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-accent" />
          </div>
        ) : filteredShifts.length === 0 ? (
          <Card className="border-border">
            <CardContent className="py-12 text-center">
              <div className="w-16 h-16 rounded-full bg-secondary mx-auto mb-4 flex items-center justify-center">
                <Calendar className="w-8 h-8 text-muted-foreground" />
              </div>
              <h3 className="font-display text-lg font-semibold text-foreground mb-2">
                {shifts.length === 0 ? 'No shifts yet' : 'No matching shifts'}
              </h3>
              <p className="text-muted-foreground mb-4">
                {shifts.length === 0 
                  ? 'Post your first shift to start finding workers'
                  : 'Try adjusting your filters to see more shifts'}
              </p>
              {shifts.length === 0 ? (
                <Link to="/employer/post-shift">
                  <Button variant="cta">
                    <Plus className="w-4 h-4 mr-2" />
                    Post Your First Shift
                  </Button>
                </Link>
              ) : (
                <Button variant="outline" onClick={clearFilters}>
                  <X className="w-4 h-4 mr-2" />
                  Clear Filters
                </Button>
              )}
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4">
            {filteredShifts.map((shift) => (
              <Card
                key={shift.id} 
                className="border-border hover:border-accent/50 transition-all duration-200"
              >
                <CardContent className="p-6">
                  <div className="flex flex-col lg:flex-row lg:items-center gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-2">
                        <h3 className="font-display text-lg font-semibold text-foreground truncate">
                          {shift.title}
                        </h3>
                        {shift.is_urgent && (
                          <Badge className="bg-cta/10 text-cta border-0">
                            <Zap className="w-3 h-3 mr-1" />
                            Urgent
                          </Badge>
                        )}
                        <Badge className={getStatusColor(shift.status)}>
                          {shift.status.replace('_', ' ')}
                        </Badge>
                      </div>
                      
                      <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Calendar className="w-4 h-4" />
                          {formatDate(shift.shift_date)}
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock className="w-4 h-4" />
                          {formatTime(shift.start_time)} - {formatTime(shift.end_time)}
                        </span>
                        <span className="flex items-center gap-1">
                          <MapPin className="w-4 h-4" />
                          {shift.location_address}
                        </span>
                        <span className="flex items-center gap-1">
                          <Users className="w-4 h-4" />
                          {shift.spots_filled}/{shift.spots_available} filled
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <p className="text-2xl font-display font-bold text-accent">
                          ${shift.hourly_rate}
                          <span className="text-sm font-normal text-muted-foreground">/hr</span>
                        </p>
                      </div>

                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon">
                            <MoreVertical className="w-5 h-5" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => navigate(`/employer/shifts/${shift.id}`)}>
                            <Eye className="w-4 h-4 mr-2" />
                            View Details
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => navigate(`/employer/shifts/${shift.id}`)}>
                            <Radio className="w-4 h-4 mr-2" />
                            Broadcast
                          </DropdownMenuItem>
                          <DropdownMenuItem 
                            onClick={() => navigate(`/employer/shifts/${shift.id}/edit`)}
                            disabled={shift.status === 'completed' || shift.status === 'cancelled'}
                          >
                            <Edit className="w-4 h-4 mr-2" />
                            Edit Shift
                            {(shift.status === 'completed' || shift.status === 'cancelled') && (
                              <span className="ml-auto text-xs text-muted-foreground">(Locked)</span>
                            )}
                          </DropdownMenuItem>
                          <DropdownMenuItem 
                            className="text-destructive"
                            onClick={() => handleCancelShift(shift.id)}
                            disabled={shift.status === 'cancelled' || shift.status === 'completed'}
                          >
                            <XCircle className="w-4 h-4 mr-2" />
                            Cancel Shift
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default EmployerShifts;
