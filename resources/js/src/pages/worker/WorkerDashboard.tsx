import { useState, useEffect } from 'react';
import { 
  Calendar, 
  DollarSign, 
  Clock, 
  Star, 
  Briefcase,
  MapPin,
  ArrowRight,
  CheckCircle,
  User,
  CreditCard,
  Loader2,
  Send
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/contexts/AuthContext';
import { apiClient, unwrapData } from '@/api/client';
import { format } from 'date-fns';
import { dateOnly, formatClockTime, parseLocalDate } from '@/lib/utils';
import { TodayShiftWidget } from '@/components/worker/TodayShiftWidget';
import { MyApplications } from '@/components/worker/MyApplications';

interface UpcomingShift {
  id: string;
  title: string;
  company: string;
  location: string;
  date: string;
  time: string;
  pay: string;
  status: 'confirmed' | 'pending';
}

interface WorkerStats {
  upcomingCount: number;
  weeklyEarnings: number;
  monthlyEarnings: number;
  totalEarnings: number;
  hoursWorked: number;
  rating: number;
}

const WorkerDashboard = () => {
  const { user, profile } = useAuth();
  const [upcomingShifts, setUpcomingShifts] = useState<UpcomingShift[]>([]);
  const [stats, setStats] = useState<WorkerStats>({
    upcomingCount: 0,
    weeklyEarnings: 0,
    monthlyEarnings: 0,
    totalEarnings: 0,
    hoursWorked: 0,
    rating: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      fetchDashboardData();
    }
  }, [user]);

  const fetchDashboardData = async () => {
    try {
      const payload = unwrapData<{
        upcoming_shifts: Array<{
          id: string;
          title: string;
          company: string;
          location: string;
          shift_date: string;
          start_time: string;
          end_time: string;
          hourly_rate: number;
          status: 'confirmed' | 'pending';
        }>;
        stats: WorkerStats;
      }>(await apiClient.get('/worker/dashboard'));

      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);

      const shifts: UpcomingShift[] = (payload?.upcoming_shifts || []).map((shift) => {
        const shiftDate = parseLocalDate(dateOnly(shift.shift_date));
        let dateLabel = format(shiftDate, 'MMM d');
        if (shiftDate.getTime() === today.getTime()) {
          dateLabel = 'Today';
        } else if (shiftDate.getTime() === tomorrow.getTime()) {
          dateLabel = 'Tomorrow';
        }

        return {
          id: shift.id,
          title: shift.title,
          company: shift.company,
          location: shift.location,
          date: dateLabel,
          time: `${formatClockTime(shift.start_time)} - ${formatClockTime(shift.end_time)}`,
          pay: `$${shift.hourly_rate}/hr`,
          status: shift.status,
        };
      });

      setUpcomingShifts(shifts.slice(0, 5));
      setStats(payload?.stats || stats);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const recentEarnings = [
    { label: 'This Week', amount: `$${stats.weeklyEarnings.toFixed(2)}` },
    { label: 'This Month', amount: `$${stats.monthlyEarnings.toFixed(2)}` },
    { label: 'All Time', amount: `$${stats.totalEarnings.toFixed(2)}` },
  ];

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <Loader2 className="w-8 h-8 animate-spin text-accent" />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl lg:text-3xl font-bold text-foreground">
              Welcome back, {profile?.first_name || 'Worker'}!
            </h1>
            <p className="text-muted-foreground mt-1">
              Here's what's happening with your shifts
            </p>
          </div>
          <Link to="/worker/shifts">
            <Button variant="cta">
              <Briefcase className="w-4 h-4 mr-2" />
              Find Shifts
            </Button>
          </Link>
        </div>


        {/* Today's Shift Check-in Widget */}
        <TodayShiftWidget />

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="border-border">
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-accent/10 flex items-center justify-center">
                  <Calendar className="w-6 h-6 text-accent" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Upcoming</p>
                  <p className="text-2xl font-display font-bold text-foreground">{stats.upcomingCount}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border">
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-success/10 flex items-center justify-center">
                  <DollarSign className="w-6 h-6 text-success" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">This Week</p>
                  <p className="text-2xl font-display font-bold text-foreground">${stats.weeklyEarnings.toFixed(0)}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border">
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-cta/10 flex items-center justify-center">
                  <Clock className="w-6 h-6 text-cta" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Hours</p>
                  <p className="text-2xl font-display font-bold text-foreground">{stats.hoursWorked}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border">
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
                  <Star className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Rating</p>
                  <p className="text-2xl font-display font-bold text-foreground">
                    {stats.rating > 0 ? stats.rating.toFixed(1) : 'N/A'}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* My Applications */}
        <MyApplications limit={5} />

        {/* Main Content */}
        <div className="grid lg:grid-cols-3 gap-6">
          {/* Upcoming Shifts */}
          <div className="lg:col-span-2">
            <Card className="border-border">
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="font-display">Upcoming Confirmed Shifts</CardTitle>
                <Link to="/worker/schedule">
                  <Button variant="ghost" size="sm">
                    View All
                    <ArrowRight className="w-4 h-4 ml-1" />
                  </Button>
                </Link>
              </CardHeader>
              <CardContent className="space-y-4">
                {upcomingShifts.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <Calendar className="w-12 h-12 mx-auto mb-3 opacity-50" />
                    <p>No confirmed shifts yet</p>
                    <Link to="/worker/shifts">
                      <Button variant="link" className="mt-2">Find shifts to apply</Button>
                    </Link>
                  </div>
                ) : (
                  upcomingShifts.filter(s => s.status === 'confirmed').map((shift) => (
                    <div
                      key={shift.id}
                      className="flex items-center gap-4 p-4 rounded-xl bg-secondary/50 hover:bg-secondary transition-colors"
                    >
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="font-semibold text-foreground truncate">
                            {shift.title}
                          </h3>
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-success/10 text-success text-xs font-medium">
                            <CheckCircle className="w-3 h-3" />
                            Confirmed
                          </span>
                        </div>
                        <p className="text-sm text-muted-foreground">{shift.company}</p>
                        <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <MapPin className="w-3 h-3" />
                            {shift.location}
                          </span>
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {shift.time}
                          </span>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-medium text-muted-foreground">{shift.date}</p>
                        <p className="text-lg font-display font-bold text-accent">{shift.pay}</p>
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>

          {/* Earnings Summary */}
          <div>
            <Card className="border-border">
              <CardHeader>
                <CardTitle className="font-display flex items-center gap-2">
                  <DollarSign className="w-5 h-5 text-success" />
                  Earnings
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {recentEarnings.map((item) => (
                  <div
                    key={item.label}
                    className="flex items-center justify-between p-4 rounded-xl bg-secondary/50"
                  >
                    <span className="text-muted-foreground">{item.label}</span>
                    <span className="font-display font-bold text-foreground">{item.amount}</span>
                  </div>
                ))}
                <Link to="/worker/earnings">
                  <Button variant="outline" className="w-full mt-4">
                    View Details
                  </Button>
                </Link>
              </CardContent>
            </Card>

            {/* Quick Actions */}
            <Card className="border-border mt-6">
              <CardHeader>
                <CardTitle className="font-display">Quick Actions</CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-2 gap-3">
                <Link to="/worker/profile">
                  <Button variant="secondary" className="w-full h-auto py-4 flex-col">
                    <User className="w-5 h-5 mb-1" />
                    <span className="text-xs">My Profile</span>
                  </Button>
                </Link>
                <Link to="/worker/payments">
                  <Button variant="secondary" className="w-full h-auto py-4 flex-col">
                    <CreditCard className="w-5 h-5 mb-1" />
                    <span className="text-xs">Payments</span>
                  </Button>
                </Link>
                <Link to="/worker/shifts">
                  <Button variant="secondary" className="w-full h-auto py-4 flex-col">
                    <Briefcase className="w-5 h-5 mb-1" />
                    <span className="text-xs">Find Shifts</span>
                  </Button>
                </Link>
                <Link to="/worker/schedule">
                  <Button variant="secondary" className="w-full h-auto py-4 flex-col">
                    <Calendar className="w-5 h-5 mb-1" />
                    <span className="text-xs">My Schedule</span>
                  </Button>
                </Link>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default WorkerDashboard;
