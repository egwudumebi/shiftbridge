import { useState, useEffect } from 'react';
import { 
  Users, 
  Briefcase, 
  DollarSign, 
  Clock,
  Star,
  ArrowRight,
  Plus,
  CheckCircle,
  AlertCircle,
  Loader2
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/contexts/AuthContext';
import { apiClient, getApiErrorMessage, unwrapData } from '@/api/client';
import { useToast } from '@/hooks/use-toast';
import { dateOnly, formatClockTime, parseLocalDate } from '@/lib/utils';

interface Stats {
  activeShifts: number;
  totalWorkers: number;
  monthlySpending: number;
  avgRating: number;
}

interface RecentApplication {
  id: string;
  worker: string;
  workerId: string;
  shift: string;
  shiftId: string;
  date: string;
  rating: number;
  status: 'pending' | 'approved' | 'rejected';
}

interface ActiveShift {
  id: string;
  title: string;
  date: string;
  time: string;
  filled: number;
  needed: number;
}

const EmployerDashboard = () => {
  const { user, profile } = useAuth();
  const { toast } = useToast();
  const [stats, setStats] = useState<Stats>({
    activeShifts: 0,
    totalWorkers: 0,
    monthlySpending: 0,
    avgRating: 0
  });
  const [recentApplications, setRecentApplications] = useState<RecentApplication[]>([]);
  const [activeShifts, setActiveShifts] = useState<ActiveShift[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      fetchDashboardData();
    }
  }, [user]);

  const fetchDashboardData = async () => {
    try {
      const payload = unwrapData<{
        stats: Stats;
        recent_applications: Array<{
          id: string;
          worker: string;
          workerId: string;
          shift: string;
          shiftId: string;
          shift_date: string;
          start_time: string;
          rating: number;
          status: 'pending' | 'approved' | 'rejected';
        }>;
        active_shifts: Array<{
          id: string;
          title: string;
          shift_date: string;
          start_time: string;
          end_time: string;
          filled: number;
          needed: number;
        }>;
      }>(await apiClient.get('/employer/dashboard'));

      setStats(payload?.stats || stats);

      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);

      const recentApps: RecentApplication[] = (payload?.recent_applications || []).map((app) => {
        const shiftDate = parseLocalDate(dateOnly(app.shift_date));
        let dateLabel = shiftDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        if (shiftDate.getTime() === today.getTime()) {
          dateLabel = `Today, ${formatClockTime(app.start_time)}`;
        } else if (shiftDate.getTime() === tomorrow.getTime()) {
          dateLabel = `Tomorrow, ${formatClockTime(app.start_time)}`;
        } else {
          dateLabel = `${dateLabel}, ${formatClockTime(app.start_time)}`;
        }

        return {
          id: app.id,
          worker: app.worker,
          workerId: app.workerId,
          shift: app.shift,
          shiftId: app.shiftId,
          date: dateLabel,
          rating: app.rating,
          status: app.status,
        };
      });
      setRecentApplications(recentApps);

      const activeShiftsList: ActiveShift[] = (payload?.active_shifts || []).map((shift) => {
        const shiftDate = parseLocalDate(dateOnly(shift.shift_date));
        let dateLabel = shiftDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        if (shiftDate.getTime() === today.getTime()) {
          dateLabel = 'Today';
        } else if (shiftDate.getTime() === tomorrow.getTime()) {
          dateLabel = 'Tomorrow';
        }

        return {
          id: shift.id,
          title: shift.title,
          date: dateLabel,
          time: `${formatClockTime(shift.start_time)} - ${formatClockTime(shift.end_time)}`,
          filled: shift.filled,
          needed: shift.needed,
        };
      });
      setActiveShifts(activeShiftsList);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (appId: string, shiftId: string) => {
    setActionLoading(appId);
    try {
      await apiClient.post(`/shift-applications/${appId}/status`, { status: 'approved' });

      toast({ title: 'Application approved' });
      fetchDashboardData();
    } catch (error) {
      console.error('Error approving:', error);
      toast({ title: 'Error', description: getApiErrorMessage(error) || 'Failed to approve application', variant: 'destructive' });
    } finally {
      setActionLoading(null);
    }
  };

  const handleReject = async (appId: string) => {
    setActionLoading(appId);
    try {
      await apiClient.post(`/shift-applications/${appId}/status`, { status: 'rejected' });

      toast({ title: 'Application rejected' });
      fetchDashboardData();
    } catch (error) {
      console.error('Error rejecting:', error);
      toast({ title: 'Error', description: getApiErrorMessage(error) || 'Failed to reject application', variant: 'destructive' });
    } finally {
      setActionLoading(null);
    }
  };

  const getColorClass = (color: string) => {
    switch (color) {
      case 'accent': return 'bg-accent/10 text-accent';
      case 'success': return 'bg-success/10 text-success';
      case 'cta': return 'bg-cta/10 text-cta';
      case 'primary': return 'bg-primary/10 text-primary';
      default: return 'bg-muted text-muted-foreground';
    }
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <Loader2 className="w-8 h-8 animate-spin text-accent" />
        </div>
      </DashboardLayout>
    );
  }

  const statCards = [
    { 
      label: 'Active Shifts', 
      value: stats.activeShifts.toString(), 
      change: 'Currently open or in progress',
      icon: <Briefcase className="w-6 h-6" />,
      color: 'accent'
    },
    { 
      label: 'Total Workers', 
      value: stats.totalWorkers.toString(), 
      change: 'Unique workers hired',
      icon: <Users className="w-6 h-6" />,
      color: 'success'
    },
    { 
      label: 'This Month', 
      value: `$${stats.monthlySpending.toLocaleString()}`, 
      change: 'Total spending',
      icon: <DollarSign className="w-6 h-6" />,
      color: 'cta'
    },
    { 
      label: 'Avg Rating', 
      value: stats.avgRating > 0 ? stats.avgRating.toFixed(1) : 'N/A', 
      change: 'Based on worker ratings',
      icon: <Star className="w-6 h-6" />,
      color: 'primary'
    },
  ];

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl lg:text-3xl font-bold text-foreground">
              Welcome back, {profile?.first_name || 'Employer'}!
            </h1>
            <p className="text-muted-foreground mt-1">
              Manage your shifts and workforce
            </p>
          </div>
          <Link to="/employer/post-shift">
            <Button variant="cta">
              <Plus className="w-4 h-4 mr-2" />
              Post New Shift
            </Button>
          </Link>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {statCards.map((stat) => (
            <Card key={stat.label} className="border-border">
              <CardContent className="pt-6">
                <div className="flex items-center gap-4">
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${getColorClass(stat.color)}`}>
                    {stat.icon}
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">{stat.label}</p>
                    <p className="text-2xl font-display font-bold text-foreground">{stat.value}</p>
                    <p className="text-xs text-muted-foreground">{stat.change}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Main Content */}
        <div className="grid lg:grid-cols-3 gap-6">
          {/* Recent Applications */}
          <div className="lg:col-span-2">
            <Card className="border-border">
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="font-display">Recent Applications</CardTitle>
                <Link to="/employer/applications">
                  <Button variant="ghost" size="sm">
                    View All
                    <ArrowRight className="w-4 h-4 ml-1" />
                  </Button>
                </Link>
              </CardHeader>
              <CardContent className="space-y-4">
                {recentApplications.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <Users className="w-12 h-12 mx-auto mb-3 opacity-50" />
                    <p>No recent applications</p>
                    <p className="text-sm mt-1">Post a shift to start receiving applications</p>
                  </div>
                ) : (
                  recentApplications.map((app) => (
                    <div
                      key={app.id}
                      className="flex items-center gap-4 p-4 rounded-xl bg-secondary/50 hover:bg-secondary transition-colors"
                    >
                      <div className="w-10 h-10 rounded-full bg-accent flex items-center justify-center text-accent-foreground font-semibold">
                        {app.worker[0]}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="font-semibold text-foreground">{app.worker}</h3>
                          {app.rating > 0 && (
                            <span className="flex items-center gap-1 text-sm text-cta">
                              <Star className="w-3 h-3 fill-current" />
                              {app.rating.toFixed(1)}
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-muted-foreground">
                          {app.shift} • {app.date}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        {app.status === 'pending' ? (
                          <>
                            <Button 
                              variant="success" 
                              size="sm" 
                              onClick={() => handleApprove(app.id, app.shiftId)}
                              disabled={actionLoading === app.id}
                            >
                              {actionLoading === app.id ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Approve'}
                            </Button>
                            <Button 
                              variant="outline" 
                              size="sm"
                              onClick={() => handleReject(app.id)}
                              disabled={actionLoading === app.id}
                            >
                              Reject
                            </Button>
                          </>
                        ) : app.status === 'approved' ? (
                          <span className="flex items-center gap-1 text-sm text-success">
                            <CheckCircle className="w-4 h-4" />
                            Approved
                          </span>
                        ) : (
                          <span className="text-sm text-muted-foreground">Rejected</span>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>

          {/* Active Shifts */}
          <div>
            <Card className="border-border">
              <CardHeader>
                <CardTitle className="font-display flex items-center gap-2">
                  <Clock className="w-5 h-5 text-accent" />
                  Active Shifts
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {activeShifts.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <Briefcase className="w-12 h-12 mx-auto mb-3 opacity-50" />
                    <p>No active shifts</p>
                    <Link to="/employer/post-shift">
                      <Button variant="link" className="mt-2">Post your first shift</Button>
                    </Link>
                  </div>
                ) : (
                  activeShifts.map((shift) => (
                    <div
                      key={shift.id}
                      className="p-4 rounded-xl bg-secondary/50"
                    >
                      <h4 className="font-semibold text-foreground mb-1">{shift.title}</h4>
                      <p className="text-sm text-muted-foreground mb-3">
                        {shift.date} • {shift.time}
                      </p>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="flex -space-x-2">
                            {Array.from({ length: Math.min(shift.filled, 3) }).map((_, i) => (
                              <div 
                                key={i}
                                className="w-6 h-6 rounded-full bg-accent border-2 border-card"
                              />
                            ))}
                          </div>
                          <span className="text-sm text-muted-foreground">
                            {shift.filled}/{shift.needed} filled
                          </span>
                        </div>
                        {shift.filled < shift.needed ? (
                          <AlertCircle className="w-5 h-5 text-warning" />
                        ) : (
                          <CheckCircle className="w-5 h-5 text-success" />
                        )}
                      </div>
                    </div>
                  ))
                )}
                <Link to="/employer/shifts">
                  <Button variant="outline" className="w-full mt-2">
                    View All Shifts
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

export default EmployerDashboard;
