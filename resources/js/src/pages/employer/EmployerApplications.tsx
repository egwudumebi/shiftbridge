import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { apiClient, getApiErrorMessage, unwrapData } from '@/api/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { Search, Filter, CheckCircle, XCircle, User, Star, Clock, Loader2, Shield } from 'lucide-react';
import { format } from 'date-fns';
import { dateOnly } from '@/lib/utils';
import { WorkerProfileModal } from '@/components/workers/WorkerProfileModal';
import { AvailabilityCalendar } from '@/components/workers/AvailabilityCalendar';
import { VerifiedBadge } from '@/components/workers/VerifiedBadge';
import { EscrowApprovalDialog } from '@/components/payments/EscrowApprovalDialog';
import { EscrowStatusBadge } from '@/components/payments/EscrowStatusBadge';

interface Application {
  id: string;
  worker_id: string;
  shift_id: string;
  status: string;
  message: string | null;
  applied_at: string;
  worker: {
    first_name: string;
    last_name: string;
    email: string;
    avatar_url: string | null;
    skills: string[] | null;
    availability: Record<string, boolean> | null;
    verification_status: string | null;
  } | null;
  shift: {
    title: string;
    shift_date: string;
    hourly_rate: number;
    start_time: string;
    end_time: string;
  } | null;
  escrow_status?: string | null;
}

const EmployerApplications = () => {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('pending');
  const [selectedWorkerId, setSelectedWorkerId] = useState<string | null>(null);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  
  // Escrow approval state
  const [escrowDialogOpen, setEscrowDialogOpen] = useState(false);
  const [selectedApplication, setSelectedApplication] = useState<Application | null>(null);

  useEffect(() => {
    if (user) {
      fetchApplications();
    }
  }, [user]);

  useEffect(() => {
    if (searchParams.get('escrow') === 'cancelled') {
      toast.info('Escrow payment was cancelled.');
      setSearchParams({});
    }
  }, [searchParams]);

  const fetchApplications = async () => {
    try {
      const apps = unwrapData<any[]>(await apiClient.get('/shift-applications')) || [];

      const enrichedApps: Application[] = apps.map((app) => {
        const profile = app.worker?.profile;
        return {
          id: app.id,
          worker_id: app.worker_id,
          shift_id: app.shift_id,
          status: app.status,
          message: app.message,
          applied_at: app.applied_at,
          worker: profile
            ? {
                first_name: profile.first_name,
                last_name: profile.last_name,
                email: app.worker?.email || profile.email,
                avatar_url: profile.avatar_url,
                skills: profile.skills,
                availability: profile.availability,
                verification_status: profile.verification_status,
              }
            : null,
          shift: app.shift
            ? {
                title: app.shift.title,
                shift_date: dateOnly(app.shift.shift_date),
                hourly_rate: app.shift.hourly_rate,
                start_time: app.shift.start_time,
                end_time: app.shift.end_time,
              }
            : null,
          escrow_status: null,
        };
      });

      setApplications(enrichedApps);
    } catch (error) {
      console.error('Error fetching applications:', error);
      toast.error('Failed to load applications');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateStatus = async (applicationId: string, newStatus: 'approved' | 'rejected') => {
    setProcessing(applicationId);
    try {
      await apiClient.post(`/shift-applications/${applicationId}/status`, { status: newStatus });

      toast.success(`Application ${newStatus === 'approved' ? 'approved' : 'rejected'}`);
      fetchApplications();
    } catch (error) {
      console.error('Error updating application:', error);
      toast.error(getApiErrorMessage(error) || 'Failed to update application');
    } finally {
      setProcessing(null);
    }
  };

  const filteredApplications = applications.filter(app => {
    const workerName = app.worker 
      ? `${app.worker.first_name} ${app.worker.last_name}`.toLowerCase()
      : '';
    const shiftTitle = app.shift?.title.toLowerCase() || '';
    const matchesSearch = workerName.includes(searchQuery.toLowerCase()) || 
                          shiftTitle.includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'all' || app.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'approved': return 'bg-green-500/10 text-green-600 border-green-500/20';
      case 'rejected': return 'bg-red-500/10 text-red-600 border-red-500/20';
      case 'pending': return 'bg-yellow-500/10 text-yellow-600 border-yellow-500/20';
      default: return 'bg-muted text-muted-foreground';
    }
  };

  const openWorkerProfile = (workerId: string) => {
    setSelectedWorkerId(workerId);
    setProfileModalOpen(true);
  };

  // Calculate estimated hours for a shift
  const calculateEstimatedHours = (startTime: string, endTime: string) => {
    const start = new Date(`1970-01-01T${startTime}`);
    const end = new Date(`1970-01-01T${endTime}`);
    let hours = (end.getTime() - start.getTime()) / (1000 * 60 * 60);
    if (hours < 0) hours += 24; // Handle overnight shifts
    return hours;
  };

  // Open escrow approval dialog
  const handleApproveWithEscrow = (app: Application) => {
    setSelectedApplication(app);
    setEscrowDialogOpen(true);
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Applications</h1>
          <p className="text-muted-foreground">Review and manage shift applications</p>
        </div>

        {/* Filters */}
        <Card>
          <CardContent className="pt-6">
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search by worker name or shift..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-full sm:w-[180px]">
                  <Filter className="h-4 w-4 mr-2" />
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Applications</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="approved">Approved</SelectItem>
                  <SelectItem value="rejected">Rejected</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Applications List */}
        {loading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : filteredApplications.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <User className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground">No applications found</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {filteredApplications.map((app) => (
              <Card key={app.id}>
                <CardContent className="pt-6">
                  <div className="flex flex-col lg:flex-row lg:items-start gap-4">
                    {/* Worker Info */}
                    <div className="flex items-start gap-4 flex-1">
                      <Avatar 
                        className="h-12 w-12 cursor-pointer hover:ring-2 ring-primary transition-all"
                        onClick={() => app.worker && openWorkerProfile(app.worker_id)}
                      >
                        <AvatarImage src={app.worker?.avatar_url || undefined} />
                        <AvatarFallback>
                          {app.worker ? `${app.worker.first_name[0]}${app.worker.last_name[0]}` : '??'}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <button 
                            onClick={() => app.worker && openWorkerProfile(app.worker_id)}
                            className="font-semibold hover:text-primary transition-colors"
                          >
                            {app.worker ? `${app.worker.first_name} ${app.worker.last_name}` : 'Unknown Worker'}
                          </button>
                          <VerifiedBadge status={app.worker?.verification_status} />
                          <Badge className={getStatusColor(app.status)}>
                            {app.status}
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground mt-1">
                          Applied for: <span className="font-medium text-foreground">{app.shift?.title}</span>
                        </p>
                        <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            Applied {format(new Date(app.applied_at), 'MMM d, yyyy')}
                          </span>
                          {app.shift?.shift_date && (
                            <span>
                              Shift: {format(new Date(app.shift.shift_date), 'MMM d, yyyy')}
                            </span>
                          )}
                        </div>

                        {/* Skills */}
                        {app.worker?.skills && app.worker.skills.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-3">
                            {app.worker.skills.slice(0, 4).map((skill, i) => (
                              <Badge key={i} variant="secondary" className="text-xs">
                                {skill}
                              </Badge>
                            ))}
                            {app.worker.skills.length > 4 && (
                              <Badge variant="outline" className="text-xs">
                                +{app.worker.skills.length - 4}
                              </Badge>
                            )}
                          </div>
                        )}

                        {/* Availability Preview */}
                        {app.worker?.availability && app.status === 'pending' && (
                          <div className="mt-3">
                            <p className="text-xs text-muted-foreground mb-1">Availability:</p>
                            <AvailabilityCalendar 
                              availability={app.worker.availability} 
                              compact={true}
                            />
                          </div>
                        )}

                        {app.message && (
                          <p className="text-sm text-muted-foreground mt-3 p-3 bg-secondary/50 rounded-lg">
                            "{app.message}"
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Actions */}
                    {app.status === 'pending' && (
                      <div className="flex gap-2 lg:flex-col">
                        <Button
                          size="sm"
                          className="gap-1 bg-green-600 hover:bg-green-700"
                          onClick={() => handleApproveWithEscrow(app)}
                          disabled={processing === app.id}
                        >
                          {processing === app.id ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Shield className="h-4 w-4" />
                          )}
                          Approve & Pay
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="gap-1 text-red-600 border-red-200 hover:bg-red-50"
                          onClick={() => handleUpdateStatus(app.id, 'rejected')}
                          disabled={processing === app.id}
                        >
                          {processing === app.id ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <XCircle className="h-4 w-4" />
                          )}
                          Reject
                        </Button>
                      </div>
                    )}

                    {/* Show escrow status for approved applications */}
                    {app.status === 'approved' && app.escrow_status && (
                      <EscrowStatusBadge status={app.escrow_status} />
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Worker Profile Modal */}
      {selectedWorkerId && (
        <WorkerProfileModal
          workerId={selectedWorkerId}
          open={profileModalOpen}
          onOpenChange={setProfileModalOpen}
        />
      )}

      {/* Escrow Approval Dialog */}
      {selectedApplication && selectedApplication.shift && selectedApplication.worker && (
        <EscrowApprovalDialog
          open={escrowDialogOpen}
          onOpenChange={setEscrowDialogOpen}
          applicationId={selectedApplication.id}
          workerId={selectedApplication.worker_id}
          workerName={`${selectedApplication.worker.first_name} ${selectedApplication.worker.last_name}`}
          shiftId={selectedApplication.shift_id}
          shiftTitle={selectedApplication.shift.title}
          shiftDate={format(new Date(selectedApplication.shift.shift_date), 'MMMM d, yyyy')}
          hourlyRate={selectedApplication.shift.hourly_rate}
          estimatedHours={calculateEstimatedHours(
            selectedApplication.shift.start_time,
            selectedApplication.shift.end_time
          )}
          onSuccess={() => {
            setEscrowDialogOpen(false);
            setSelectedApplication(null);
            fetchApplications();
          }}
        />
      )}
    </DashboardLayout>
  );
};

export default EmployerApplications;
