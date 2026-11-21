import { useState, useEffect } from 'react';
import { 
  Users, 
  Briefcase, 
  DollarSign, 
  TrendingUp, 
  AlertTriangle,
  CheckCircle,
  Clock,
  Gift,
  ArrowUp,
  ArrowDown,
  Activity,
  Loader2,
  XCircle,
  Bell
} from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { apiClient, getApiErrorMessage, unwrapData } from '@/api/client';
import { useToast } from '@/hooks/use-toast';

interface Stats {
  totalUsers: number;
  totalWorkers: number;
  totalEmployers: number;
  activeShifts: number;
  completedShifts: number;
  totalRevenue: number;
  referralPayouts: number;
  pendingPayments: number;
}

interface RecentActivity {
  id: string;
  type: 'user' | 'shift' | 'payment' | 'application' | 'alert';
  message: string;
  time: string;
  icon: React.ReactNode;
  severity?: string;
}

const AdminDashboard = () => {
  const [stats, setStats] = useState<Stats | null>(null);
  const [recentActivity, setRecentActivity] = useState<RecentActivity[]>([]);
  const [pendingActions, setPendingActions] = useState({
    pendingApplications: 0,
    pendingPayments: 0,
    unverifiedWorkers: 0,
    openShifts: 0,
  });
  const [isLoading, setIsLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const activityIcon = (type?: string, severity?: string, message?: string) => {
    if (type === 'payment') return <DollarSign className="w-4 h-4" />;
    if (type === 'application' || type === 'user') return <Users className="w-4 h-4" />;
    if (type === 'shift') return <Briefcase className="w-4 h-4" />;
    if (type === 'alert') {
      if (message?.toLowerCase().includes('cancel')) return <XCircle className="w-4 h-4" />;
      if (severity === 'critical') return <AlertTriangle className="w-4 h-4" />;
      return <Bell className="w-4 h-4" />;
    }
    return <Activity className="w-4 h-4" />;
  };

  const fetchDashboardData = async () => {
    try {
      const data = unwrapData<{
        stats: Stats;
        pending_actions: {
          pendingApplications: number;
          pendingPayments: number;
          unverifiedWorkers: number;
          openShifts: number;
        };
        recent_activity: Array<{
          id: string;
          type?: string;
          message: string;
          time?: string;
          severity?: string;
        }>;
      }>(await apiClient.get('/admin/dashboard'));

      if (data?.stats) {
        setStats(data.stats);
      }

      if (data?.pending_actions) {
        setPendingActions(data.pending_actions);
      }

      const knownTypes: RecentActivity['type'][] = ['user', 'shift', 'payment', 'application', 'alert'];
      const activities: RecentActivity[] = (data?.recent_activity || []).map((item) => ({
        id: String(item.id),
        type: knownTypes.includes(item.type as RecentActivity['type'])
          ? (item.type as RecentActivity['type'])
          : 'alert',
        message: item.message,
        time: item.time ? formatTimeAgo(new Date(item.time)) : 'Just now',
        icon: activityIcon(item.type, item.severity, item.message),
        severity: item.severity,
      }));

      setRecentActivity(activities);
    } catch (error) {
      console.error('Error fetching dashboard data');
      toast({
        title: 'Error',
        description: getApiErrorMessage(error) || 'Failed to load dashboard data',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const formatTimeAgo = (date: Date) => {
    const seconds = Math.floor((new Date().getTime() - date.getTime()) / 1000);
    
    if (seconds < 60) return 'Just now';
    if (seconds < 3600) return `${Math.floor(seconds / 60)} min ago`;
    if (seconds < 86400) return `${Math.floor(seconds / 3600)} hr ago`;
    return `${Math.floor(seconds / 86400)} days ago`;
  };

  const parseTimeAgo = (timeStr: string): number => {
    if (timeStr === 'Just now') return 0;
    const match = timeStr.match(/(\d+)\s*(min|hr|days)/);
    if (!match) return 0;
    const value = parseInt(match[1]);
    const unit = match[2];
    if (unit === 'min') return value;
    if (unit === 'hr') return value * 60;
    if (unit === 'days') return value * 1440;
    return 0;
  };

  const statCards = stats ? [
    { 
      label: 'Total Users', 
      value: stats.totalUsers.toLocaleString(), 
      subtext: `${stats.totalWorkers} workers, ${stats.totalEmployers} employers`,
      icon: <Users className="w-6 h-6" />,
    },
    { 
      label: 'Active Shifts', 
      value: stats.activeShifts.toLocaleString(), 
      subtext: `${stats.completedShifts} completed`,
      icon: <Briefcase className="w-6 h-6" />,
    },
    { 
      label: 'Platform Revenue', 
      value: `$${stats.totalRevenue.toLocaleString()}`, 
      subtext: 'From platform fees',
      icon: <DollarSign className="w-6 h-6" />,
    },
    { 
      label: 'Referral Payouts', 
      value: `$${stats.referralPayouts.toLocaleString()}`, 
      subtext: 'Commission paid out',
      icon: <Gift className="w-6 h-6" />,
    },
  ] : [];

  const pendingActionsList = [
    { label: 'Pending Applications', count: pendingActions.pendingApplications, urgent: pendingActions.pendingApplications > 5 },
    { label: 'Pending Payments', count: pendingActions.pendingPayments, urgent: pendingActions.pendingPayments > 3 },
    { label: 'Unverified Workers', count: pendingActions.unverifiedWorkers, urgent: false },
    { label: 'Open Shifts', count: pendingActions.openShifts, urgent: false },
  ];

  if (isLoading) {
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
              Admin Dashboard
            </h1>
            <p className="text-muted-foreground mt-1">
              Platform overview and management
            </p>
          </div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Activity className="w-4 h-4 text-success animate-pulse" />
            <span>Live data • Last updated: Just now</span>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {statCards.map((stat) => (
            <Card key={stat.label} className="border-border">
              <CardContent className="pt-6">
                <div className="flex items-start justify-between mb-4">
                  <div className="w-12 h-12 rounded-xl bg-accent/10 flex items-center justify-center text-accent">
                    {stat.icon}
                  </div>
                </div>
                <p className="text-2xl font-display font-bold text-foreground">{stat.value}</p>
                <p className="text-sm text-muted-foreground">{stat.label}</p>
                <p className="text-xs text-muted-foreground mt-1">{stat.subtext}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Main Content */}
        <div className="grid lg:grid-cols-3 gap-6">
          {/* Activity Feed */}
          <div className="lg:col-span-2">
            <Card className="border-border">
              <CardHeader>
                <CardTitle className="font-display">Recent Activity</CardTitle>
              </CardHeader>
              <CardContent>
                {recentActivity.length === 0 ? (
                  <p className="text-muted-foreground text-center py-8">No recent activity</p>
                ) : (
                  <div className="space-y-4">
                    {recentActivity.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center gap-4 p-4 rounded-xl bg-secondary/50"
                      >
                        <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                          item.type === 'payment'
                            ? 'bg-success/10 text-success'
                            : item.type === 'alert' && item.severity === 'warning'
                            ? 'bg-warning/10 text-warning'
                            : item.type === 'alert' && item.severity === 'critical'
                            ? 'bg-destructive/10 text-destructive'
                            : 'bg-accent/10 text-accent'
                        }`}>
                          {item.icon}
                        </div>
                        <div className="flex-1">
                          <p className="text-foreground">{item.message}</p>
                          <p className="text-sm text-muted-foreground">{item.time}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Pending Actions */}
          <div className="space-y-6">
            <Card className="border-border">
              <CardHeader>
                <CardTitle className="font-display flex items-center gap-2">
                  <Clock className="w-5 h-5 text-warning" />
                  Pending Actions
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {pendingActionsList.map((action) => (
                  <div
                    key={action.label}
                    className="flex items-center justify-between p-3 rounded-lg bg-secondary/50 hover:bg-secondary transition-colors cursor-pointer"
                  >
                    <span className="text-foreground">{action.label}</span>
                    <Badge className={action.urgent ? 'bg-destructive' : 'bg-muted'}>
                      {action.count}
                    </Badge>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card className="border-border">
              <CardHeader>
                <CardTitle className="font-display flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-success" />
                  Quick Stats
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="p-3 rounded-lg bg-secondary/50">
                  <p className="text-sm text-muted-foreground">Active Shifts</p>
                  <p className="text-xl font-bold text-foreground">{stats?.activeShifts || 0}</p>
                </div>
                <div className="p-3 rounded-lg bg-secondary/50">
                  <p className="text-sm text-muted-foreground">Completed Shifts</p>
                  <p className="text-xl font-bold text-foreground">{stats?.completedShifts || 0}</p>
                </div>
                <div className="p-3 rounded-lg bg-secondary/50">
                  <p className="text-sm text-muted-foreground">Pending Payments</p>
                  <p className="text-xl font-bold text-foreground">{stats?.pendingPayments || 0}</p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default AdminDashboard;
