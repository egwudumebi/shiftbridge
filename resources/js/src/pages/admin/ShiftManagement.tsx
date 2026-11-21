import { useState, useEffect } from 'react';
import { 
  Briefcase, 
  Search, 
  Filter, 
  MoreVertical, 
  Clock,
  MapPin,
  DollarSign,
  Users,
  Calendar,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Play,
  Pause
} from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { apiClient, getApiErrorMessage, unwrapData } from '@/api/client';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { parseLocalDate } from '@/lib/utils';

interface Shift {
  id: string;
  title: string;
  employer_id: string;
  shift_date: string;
  start_time: string;
  end_time: string;
  hourly_rate: number;
  location_address: string;
  spots_available: number;
  spots_filled: number;
  status: string;
  is_urgent: boolean | null;
  created_at: string;
}

const statusColors: Record<string, string> = {
  draft: 'bg-muted text-muted-foreground',
  open: 'bg-success/10 text-success',
  filled: 'bg-accent/10 text-accent',
  in_progress: 'bg-cta/10 text-cta',
  completed: 'bg-primary/10 text-primary',
  cancelled: 'bg-destructive/10 text-destructive',
};

const ShiftManagement = () => {
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  useEffect(() => {
    fetchShifts();
  }, []);

  const fetchShifts = async () => {
    try {
      const data = unwrapData<Shift[]>(await apiClient.get('/shifts')) || [];
      setShifts(data);
    } catch (error) {
      console.error('Error fetching shifts:', error);
      toast.error(getApiErrorMessage(error) || 'Failed to fetch shifts');
    } finally {
      setLoading(false);
    }
  };

  const updateShiftStatus = async (shiftId: string, newStatus: 'draft' | 'open' | 'filled' | 'in_progress' | 'completed' | 'cancelled') => {
    try {
      unwrapData(await apiClient.put(`/shifts/${shiftId}`, { status: newStatus }));

      setShifts(shifts.map(s =>
        s.id === shiftId ? { ...s, status: newStatus } : s
      ));
      toast.success(`Shift status updated to ${newStatus}`);
    } catch (error) {
      console.error('Error updating shift:', error);
      toast.error(getApiErrorMessage(error) || 'Failed to update shift status');
    }
  };

  const filteredShifts = shifts.filter(shift => {
    const matchesSearch = shift.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      shift.location_address.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'all' || shift.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const openShifts = shifts.filter(s => s.status === 'open').length;
  const filledShifts = shifts.filter(s => s.status === 'filled').length;
  const completedShifts = shifts.filter(s => s.status === 'completed').length;
  const totalRevenue = shifts.reduce((sum, s) => {
    const hours = 8; // Estimate
    return sum + (s.hourly_rate * hours * s.spots_filled);
  }, 0);

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="font-display text-2xl lg:text-3xl font-bold text-foreground">
            Shift Management
          </h1>
          <p className="text-muted-foreground mt-1">
            Monitor and manage all platform shifts
          </p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="border-border">
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-accent/10 flex items-center justify-center">
                  <Briefcase className="w-6 h-6 text-accent" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Total Shifts</p>
                  <p className="text-2xl font-display font-bold text-foreground">{shifts.length}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border">
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-success/10 flex items-center justify-center">
                  <Play className="w-6 h-6 text-success" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Open</p>
                  <p className="text-2xl font-display font-bold text-foreground">{openShifts}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border">
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-cta/10 flex items-center justify-center">
                  <CheckCircle className="w-6 h-6 text-cta" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Completed</p>
                  <p className="text-2xl font-display font-bold text-foreground">{completedShifts}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border">
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
                  <DollarSign className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Est. Revenue</p>
                  <p className="text-2xl font-display font-bold text-foreground">
                    ${totalRevenue.toLocaleString()}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <Card className="border-border">
          <CardContent className="pt-6">
            <div className="flex flex-col lg:flex-row gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Search shifts by title or location..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-full lg:w-[180px]">
                  <Filter className="w-4 h-4 mr-2" />
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="draft">Draft</SelectItem>
                  <SelectItem value="open">Open</SelectItem>
                  <SelectItem value="filled">Filled</SelectItem>
                  <SelectItem value="in_progress">In Progress</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Shifts List */}
        <Card className="border-border">
          <CardHeader>
            <CardTitle className="font-display">Shifts ({filteredShifts.length})</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-3">
                {[1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className="h-20 bg-secondary/50 rounded-xl animate-pulse" />
                ))}
              </div>
            ) : filteredShifts.length > 0 ? (
              <div className="space-y-3">
                {filteredShifts.map((shift) => (
                  <div
                    key={shift.id}
                    className="flex items-center gap-4 p-4 rounded-xl bg-secondary/50 hover:bg-secondary transition-colors"
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-semibold text-foreground truncate">
                          {shift.title}
                        </h3>
                        {shift.is_urgent && (
                          <Badge className="bg-destructive text-destructive-foreground">Urgent</Badge>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {format(parseLocalDate(shift.shift_date), 'MMM d, yyyy')}
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {shift.start_time} - {shift.end_time}
                        </span>
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3 h-3" />
                          {shift.location_address}
                        </span>
                      </div>
                    </div>
                    <div className="text-center hidden lg:block">
                      <p className="text-sm text-muted-foreground">Spots</p>
                      <p className="font-semibold text-foreground">
                        {shift.spots_filled}/{shift.spots_available}
                      </p>
                    </div>
                    <div className="text-center hidden lg:block">
                      <p className="text-sm text-muted-foreground">Rate</p>
                      <p className="font-semibold text-success">${shift.hourly_rate}/hr</p>
                    </div>
                    <Badge className={statusColors[shift.status] || 'bg-muted'}>
                      {shift.status.replace('_', ' ')}
                    </Badge>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon">
                          <MoreVertical className="w-4 h-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => updateShiftStatus(shift.id, 'open')}>
                          <Play className="w-4 h-4 mr-2" />
                          Set Open
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => updateShiftStatus(shift.id, 'in_progress')}>
                          <Clock className="w-4 h-4 mr-2" />
                          Set In Progress
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => updateShiftStatus(shift.id, 'completed')}>
                          <CheckCircle className="w-4 h-4 mr-2" />
                          Mark Completed
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem 
                          className="text-destructive"
                          onClick={() => updateShiftStatus(shift.id, 'cancelled')}
                        >
                          <XCircle className="w-4 h-4 mr-2" />
                          Cancel Shift
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12 text-muted-foreground">
                <Briefcase className="w-12 h-12 mx-auto mb-3 opacity-50" />
                <p>No shifts found matching your criteria</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default ShiftManagement;