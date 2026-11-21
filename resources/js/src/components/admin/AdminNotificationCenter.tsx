import { useState, useEffect } from 'react';
import { apiClient, getApiErrorMessage, unwrapData } from '@/api/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  Bell, 
  AlertTriangle, 
  AlertCircle, 
  Info, 
  Check, 
  Clock,
  DollarSign,
  Users,
  Shield,
  RefreshCw
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { useToast } from '@/hooks/use-toast';

interface SystemAlert {
  id: string;
  type: string;
  severity: string;
  title: string;
  message: string;
  data: any;
  is_read: boolean;
  created_at: string;
}

interface DisputeWithSLA {
  id: string;
  dispute_type: string;
  status: string;
  reason: string;
  priority: string | null;
  sla_deadline: string | null;
  escalation_level: number | null;
  created_at: string;
  payment_id: string;
}

export const AdminNotificationCenter = () => {
  const [alerts, setAlerts] = useState<SystemAlert[]>([]);
  const [disputes, setDisputes] = useState<DisputeWithSLA[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('all');
  const { toast } = useToast();

  useEffect(() => {
    fetchData(true);
    const interval = window.setInterval(() => fetchData(false), 20000);
    return () => window.clearInterval(interval);
  }, []);

  const fetchData = async (showSpinner = false) => {
    if (showSpinner) setLoading(true);
    try {
      const [alertsData, disputesData] = await Promise.all([
        unwrapData<SystemAlert[]>(await apiClient.get('/admin/alerts')) || [],
        unwrapData<DisputeWithSLA[]>(await apiClient.get('/disputes')) || [],
      ]);

      setAlerts(alertsData);
      setDisputes(
        disputesData.filter((d) => ['open', 'under_review', 'escalated'].includes(d.status))
      );
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const markAsRead = async (alertId: string) => {
    try {
      unwrapData(await apiClient.post(`/admin/alerts/${alertId}/read`));
      setAlerts((prev) =>
        prev.map((a) => (a.id === alertId ? { ...a, is_read: true } : a))
      );
    } catch (error) {
      console.error('Error marking alert read:', getApiErrorMessage(error));
    }
  };

  const markAllAsRead = async () => {
    try {
      const unread = alerts.filter((a) => !a.is_read);
      await Promise.all(unread.map((a) => apiClient.post(`/admin/alerts/${a.id}/read`)));
      setAlerts((prev) => prev.map((a) => ({ ...a, is_read: true })));
      toast({ title: 'All alerts marked as read' });
    } catch (error) {
      toast({ title: 'Error', description: getApiErrorMessage(error), variant: 'destructive' });
    }
  };

  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case 'critical':
        return <AlertCircle className="h-5 w-5 text-destructive" />;
      case 'warning':
        return <AlertTriangle className="h-5 w-5 text-yellow-500" />;
      default:
        return <Info className="h-5 w-5 text-blue-500" />;
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'dispute':
        return <Shield className="h-4 w-4" />;
      case 'payment':
        return <DollarSign className="h-4 w-4" />;
      case 'user':
        return <Users className="h-4 w-4" />;
      default:
        return <Bell className="h-4 w-4" />;
    }
  };

  const getSLAStatus = (deadline: string) => {
    const now = new Date();
    const slaDate = new Date(deadline);
    const hoursRemaining = (slaDate.getTime() - now.getTime()) / (1000 * 60 * 60);

    if (hoursRemaining < 0) {
      return { status: 'breached', label: 'SLA Breached', variant: 'destructive' as const };
    } else if (hoursRemaining < 4) {
      return { status: 'critical', label: `${Math.round(hoursRemaining)}h left`, variant: 'destructive' as const };
    } else if (hoursRemaining < 12) {
      return { status: 'warning', label: `${Math.round(hoursRemaining)}h left`, variant: 'secondary' as const };
    }
    return { status: 'ok', label: `${Math.round(hoursRemaining)}h left`, variant: 'outline' as const };
  };

  const filteredAlerts = alerts.filter((alert) => {
    if (activeTab === 'all') return true;
    if (activeTab === 'unread') return !alert.is_read;
    return alert.type === activeTab;
  });

  const unreadCount = alerts.filter((a) => !a.is_read).length;
  const criticalCount = alerts.filter((a) => a.severity === 'critical' && !a.is_read).length;
  const breachedSLACount = disputes.filter((d) => d.sla_deadline && new Date(d.sla_deadline) < new Date()).length;

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Unread Alerts</p>
                <p className="text-2xl font-bold">{unreadCount}</p>
              </div>
              <Bell className="h-8 w-8 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>

        <Card className={criticalCount > 0 ? 'border-destructive' : ''}>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Critical Alerts</p>
                <p className="text-2xl font-bold text-destructive">{criticalCount}</p>
              </div>
              <AlertCircle className="h-8 w-8 text-destructive" />
            </div>
          </CardContent>
        </Card>

        <Card className={breachedSLACount > 0 ? 'border-destructive' : ''}>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">SLA Breaches</p>
                <p className="text-2xl font-bold text-destructive">{breachedSLACount}</p>
              </div>
              <Clock className="h-8 w-8 text-destructive" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Active Disputes</p>
                <p className="text-2xl font-bold">{disputes.length}</p>
              </div>
              <Shield className="h-8 w-8 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* System Alerts */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Bell className="h-5 w-5" />
              System Alerts
            </CardTitle>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={fetchData}>
                <RefreshCw className="h-4 w-4" />
              </Button>
              {unreadCount > 0 && (
                <Button variant="outline" size="sm" onClick={markAllAsRead}>
                  <Check className="h-4 w-4 mr-1" />
                  Mark All Read
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent>
            <Tabs value={activeTab} onValueChange={setActiveTab}>
              <TabsList className="mb-4">
                <TabsTrigger value="all">All</TabsTrigger>
                <TabsTrigger value="unread">
                  Unread {unreadCount > 0 && `(${unreadCount})`}
                </TabsTrigger>
                <TabsTrigger value="dispute">Disputes</TabsTrigger>
                <TabsTrigger value="payment">Payments</TabsTrigger>
              </TabsList>

              <ScrollArea className="h-[400px]">
                <div className="space-y-3">
                  {loading ? (
                    <p className="text-center text-muted-foreground py-8">Loading...</p>
                  ) : filteredAlerts.length === 0 ? (
                    <p className="text-center text-muted-foreground py-8">No alerts found</p>
                  ) : (
                    filteredAlerts.map((alert) => (
                      <div
                        key={alert.id}
                        className={`p-4 rounded-lg border ${
                          alert.is_read ? 'bg-muted/30' : 'bg-card'
                        } ${alert.severity === 'critical' ? 'border-destructive' : ''}`}
                      >
                        <div className="flex items-start gap-3">
                          {getSeverityIcon(alert.severity)}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <h4 className="font-medium truncate">{alert.title}</h4>
                              <Badge variant="outline" className="shrink-0">
                                {getTypeIcon(alert.type)}
                                <span className="ml-1">{alert.type}</span>
                              </Badge>
                            </div>
                            <p className="text-sm text-muted-foreground">{alert.message}</p>
                            <p className="text-xs text-muted-foreground mt-1">
                              {formatDistanceToNow(new Date(alert.created_at), { addSuffix: true })}
                            </p>
                          </div>
                          {!alert.is_read && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => markAsRead(alert.id)}
                            >
                              <Check className="h-4 w-4" />
                            </Button>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </ScrollArea>
            </Tabs>
          </CardContent>
        </Card>

        {/* SLA Tracking */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5" />
              Dispute SLA Tracking
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-[450px]">
              <div className="space-y-3">
                {loading ? (
                  <p className="text-center text-muted-foreground py-8">Loading...</p>
                ) : disputes.length === 0 ? (
                  <p className="text-center text-muted-foreground py-8">No active disputes</p>
                ) : (
                  disputes.map((dispute) => {
                    const slaStatus = dispute.sla_deadline
                      ? getSLAStatus(dispute.sla_deadline)
                      : null;

                    return (
                      <div
                        key={dispute.id}
                        className={`p-4 rounded-lg border ${
                          slaStatus?.status === 'breached' ? 'border-destructive bg-destructive/5' : ''
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <Badge variant={dispute.priority === 'critical' ? 'destructive' : 'secondary'}>
                                {dispute.priority}
                              </Badge>
                              <Badge variant="outline">{dispute.dispute_type}</Badge>
                              {dispute.escalation_level > 0 && (
                                <Badge variant="destructive">
                                  Escalation L{dispute.escalation_level}
                                </Badge>
                              )}
                            </div>
                            <p className="text-sm text-muted-foreground truncate">
                              {dispute.reason}
                            </p>
                            <p className="text-xs text-muted-foreground mt-1">
                              Created {formatDistanceToNow(new Date(dispute.created_at), { addSuffix: true })}
                            </p>
                          </div>
                          <div className="text-right shrink-0">
                            {slaStatus && (
                              <Badge variant={slaStatus.variant}>{slaStatus.label}</Badge>
                            )}
                            <p className="text-xs text-muted-foreground mt-1">
                              {dispute.status}
                            </p>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
