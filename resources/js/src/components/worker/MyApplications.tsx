import { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { Clock, MapPin, DollarSign, CheckCircle, XCircle, Loader2, AlertCircle, Send } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { apiClient, getApiErrorMessage, unwrapData } from '@/api/client';
import { toast } from 'sonner';
import { dateOnly, employerDisplayName } from '@/lib/utils';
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

interface ShiftApplication {
  id: string;
  status: string;
  applied_at: string;
  shift: {
    id: string;
    title: string;
    shift_date: string;
    start_time: string;
    end_time: string;
    hourly_rate: number;
    location_address: string;
    employer_id: string;
  };
  employer_name?: string;
}

interface MyApplicationsProps {
  showAll?: boolean;
  limit?: number;
}

export const MyApplications = ({ showAll = false, limit = 5 }: MyApplicationsProps) => {
  const { user } = useAuth();
  const [applications, setApplications] = useState<ShiftApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [withdrawing, setWithdrawing] = useState<string | null>(null);
  const [withdrawDialogOpen, setWithdrawDialogOpen] = useState(false);
  const [selectedApp, setSelectedApp] = useState<ShiftApplication | null>(null);

  useEffect(() => {
    if (user) {
      fetchApplications();
    }
  }, [user]);

  const fetchApplications = async () => {
    try {
      const data = unwrapData<any[]>(await apiClient.get('/shift-applications', {
        params: showAll ? {} : { limit },
      })) || [];

      const validApps = data
        .filter((app) => app.shift)
        .map((app) => ({
          ...app,
          shift: {
            ...app.shift,
            shift_date: dateOnly(app.shift.shift_date),
          },
          employer_name: employerDisplayName(app.shift?.employer?.profile),
        })) as ShiftApplication[];

      setApplications(validApps);
    } catch (error) {
      console.error('Error fetching applications:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleWithdraw = async () => {
    if (!selectedApp) return;

    setWithdrawing(selectedApp.id);
    try {
      await apiClient.post(`/shift-applications/${selectedApp.id}/status`, { status: 'withdrawn' });

      toast.success('Application withdrawn successfully');
      fetchApplications();
    } catch (error) {
      console.error('Error withdrawing application:', error);
      toast.error(getApiErrorMessage(error) || 'Failed to withdraw application');
    } finally {
      setWithdrawing(null);
      setWithdrawDialogOpen(false);
      setSelectedApp(null);
    }
  };

  const formatTime = (timeStr: string) => {
    const [hours, minutes] = timeStr.split(':');
    const hour = parseInt(hours);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const hour12 = hour % 12 || 12;
    return `${hour12}:${minutes} ${ampm}`;
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'pending':
        return (
          <Badge variant="secondary" className="bg-cta/10 text-cta">
            <Clock className="w-3 h-3 mr-1" />
            Pending
          </Badge>
        );
      case 'approved':
      case 'accepted':
      case 'confirmed':
        return (
          <Badge variant="secondary" className="bg-success/10 text-success">
            <CheckCircle className="w-3 h-3 mr-1" />
            Approved
          </Badge>
        );
      case 'rejected':
        return (
          <Badge variant="secondary" className="bg-destructive/10 text-destructive">
            <XCircle className="w-3 h-3 mr-1" />
            Rejected
          </Badge>
        );
      case 'withdrawn':
        return (
          <Badge variant="secondary" className="bg-muted text-muted-foreground">
            <XCircle className="w-3 h-3 mr-1" />
            Withdrawn
          </Badge>
        );
      case 'completed':
        return (
          <Badge variant="secondary" className="bg-primary/10 text-primary">
            <CheckCircle className="w-3 h-3 mr-1" />
            Completed
          </Badge>
        );
      default:
        return (
          <Badge variant="secondary">
            {status}
          </Badge>
        );
    }
  };

  if (loading) {
    return (
      <Card className="border-border">
        <CardHeader>
          <CardTitle className="font-display flex items-center gap-2">
            <Send className="w-5 h-5 text-accent" />
            My Applications
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex justify-center py-8">
            <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
          </div>
        </CardContent>
      </Card>
    );
  }

  const pendingApps = applications.filter(app => app.status === 'pending');
  const otherApps = applications.filter(app => app.status !== 'pending');

  return (
    <>
      <Card className="border-border">
        <CardHeader>
          <CardTitle className="font-display flex items-center gap-2">
            <Send className="w-5 h-5 text-accent" />
            My Applications
            {pendingApps.length > 0 && (
              <Badge variant="secondary" className="ml-2 bg-cta/10 text-cta">
                {pendingApps.length} pending
              </Badge>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {applications.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Send className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p>No applications yet</p>
              <p className="text-sm mt-1">Apply to shifts to get started!</p>
            </div>
          ) : (
            <div className="space-y-3">
              {/* Pending applications first */}
              {pendingApps.map((app) => (
                <ApplicationCard 
                  key={app.id} 
                  app={app} 
                  formatTime={formatTime}
                  getStatusBadge={getStatusBadge}
                  onWithdraw={() => {
                    setSelectedApp(app);
                    setWithdrawDialogOpen(true);
                  }}
                  withdrawing={withdrawing === app.id}
                />
              ))}
              
              {/* Other applications */}
              {otherApps.slice(0, showAll ? undefined : limit - pendingApps.length).map((app) => (
                <ApplicationCard 
                  key={app.id} 
                  app={app} 
                  formatTime={formatTime}
                  getStatusBadge={getStatusBadge}
                  onWithdraw={() => {
                    setSelectedApp(app);
                    setWithdrawDialogOpen(true);
                  }}
                  withdrawing={withdrawing === app.id}
                />
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <AlertDialog open={withdrawDialogOpen} onOpenChange={setWithdrawDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Withdraw Application?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to withdraw your application for "{selectedApp?.shift.title}"? 
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleWithdraw} className="bg-destructive text-destructive-foreground">
              Withdraw
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};

interface ApplicationCardProps {
  app: ShiftApplication;
  formatTime: (time: string) => string;
  getStatusBadge: (status: string) => JSX.Element;
  onWithdraw: () => void;
  withdrawing: boolean;
}

const ApplicationCard = ({ app, formatTime, getStatusBadge, onWithdraw, withdrawing }: ApplicationCardProps) => {
  const shiftDate = new Date(app.shift.shift_date);
  const isPast = shiftDate < new Date();
  const canWithdraw = app.status === 'pending' && !isPast;

  return (
    <div className={`p-4 rounded-xl bg-secondary/50 ${isPast ? 'opacity-60' : ''}`}>
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <h3 className="font-semibold text-foreground truncate">
              {app.shift.title}
            </h3>
            {getStatusBadge(app.status)}
          </div>
          <p className="text-sm text-muted-foreground mb-2">
            {app.employer_name}
          </p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
            <span className="flex items-center gap-1">
              <Clock className="w-3 h-3" />
              {format(shiftDate, 'MMM d, yyyy')} • {formatTime(app.shift.start_time)} - {formatTime(app.shift.end_time)}
            </span>
            <span className="flex items-center gap-1">
              <DollarSign className="w-3 h-3" />
              ${app.shift.hourly_rate}/hr
            </span>
          </div>
          <div className="flex items-center gap-1 mt-1 text-sm text-muted-foreground">
            <MapPin className="w-3 h-3 flex-shrink-0" />
            <span className="truncate">{app.shift.location_address}</span>
          </div>
          <p className="text-xs text-muted-foreground mt-2">
            Applied {format(new Date(app.applied_at), 'MMM d, yyyy h:mm a')}
          </p>
        </div>
        
        {canWithdraw && (
          <Button 
            variant="ghost" 
            size="sm"
            onClick={onWithdraw}
            disabled={withdrawing}
            className="text-destructive hover:text-destructive hover:bg-destructive/10"
          >
            {withdrawing ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <XCircle className="w-4 h-4" />
            )}
          </Button>
        )}
      </div>
    </div>
  );
};

export default MyApplications;
