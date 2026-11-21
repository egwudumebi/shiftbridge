import { useState, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { 
  ArrowLeft, 
  Calendar, 
  Clock, 
  MapPin, 
  Users,
  DollarSign,
  Zap,
  Edit,
  XCircle as CancelIcon,
  Loader2,
  CheckCircle,
  XCircle,
  MessageSquare,
  Star,
  Shield
} from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { BroadcastManager } from '@/components/broadcasts/BroadcastManager';
import { WorkerProfileModal } from '@/components/workers/WorkerProfileModal';
import { ShiftCompletionFlow } from '@/components/shifts/ShiftCompletionFlow';
import { RatingDialog } from '@/components/shifts/RatingDialog';
import { EscrowApprovalDialog } from '@/components/payments/EscrowApprovalDialog';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { apiClient, getApiErrorMessage, unwrapData } from '@/api/client';
import { toast as sonnerToast } from 'sonner';
import { format } from 'date-fns';
import { dateOnly } from '@/lib/utils';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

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
  required_skills: string[] | null;
  notes: string | null;
  created_at: string;
}

interface Application {
  id: string;
  worker_id: string;
  status: string;
  applied_at: string;
  message: string | null;
  profile: {
    first_name: string;
    last_name: string;
    avatar_url: string | null;
    skills: string[] | null;
  } | null;
  worker_score?: {
    reliability_score: number;
    avg_rating: number;
    completed_shifts: number;
  } | null;
  skills_match_percent?: number;
}

const ShiftDetail = () => {
  const { shiftId } = useParams<{ shiftId: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  
  const [shift, setShift] = useState<Shift | null>(null);
  const [applications, setApplications] = useState<Application[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [selectedWorkerId, setSelectedWorkerId] = useState<string | null>(null);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [ratingWorkerId, setRatingWorkerId] = useState<string | null>(null);
  const [ratingWorkerName, setRatingWorkerName] = useState<string>('');
  const [existingRatings, setExistingRatings] = useState<Set<string>>(new Set());
  
  // Escrow approval state
  const [escrowDialogOpen, setEscrowDialogOpen] = useState(false);
  const [selectedApplication, setSelectedApplication] = useState<Application | null>(null);

  useEffect(() => {
    if (shiftId) {
      fetchShiftDetails();
    }
  }, [shiftId]);

  useEffect(() => {
    const sessionId = searchParams.get('session_id');
    const escrow = searchParams.get('escrow');
    if (!sessionId) {
      if (escrow === 'success') {
        sonnerToast.success('Escrow payment received. Refreshing shift…');
        setSearchParams({});
        fetchShiftDetails();
      }
      return;
    }

    (async () => {
      try {
        await apiClient.post('/payments/confirm-checkout', { session_id: sessionId });
        sonnerToast.success('Escrow payment secured. The worker has been approved.');
        await fetchShiftDetails();
      } catch (error) {
        sonnerToast.error(getApiErrorMessage(error) || 'Could not confirm the escrow payment yet.');
      } finally {
        setSearchParams({});
      }
    })();
  }, [searchParams]);

  const fetchShiftDetails = async () => {
    if (!shiftId) return;

    try {
      const shiftData = unwrapData<any>(await apiClient.get(`/shifts/${shiftId}`));
      setShift({
        ...shiftData,
        shift_date: dateOnly(shiftData.shift_date),
      });

      const applicationsData = unwrapData<any[]>(await apiClient.get('/shift-applications', {
        params: { shift_id: shiftId },
      })) || [];

      const shiftSkills = shiftData.required_skills || [];

      const appsWithData = applicationsData.map((app) => {
        const workerProfile = app.worker?.profile || null;
        const workerSkills = workerProfile?.skills || [];
        let skillsMatchPercent = 100;
        if (shiftSkills.length > 0) {
          const matchingCount = shiftSkills.filter((reqSkill: string) =>
            workerSkills.some((workerSkill: string) =>
              workerSkill.toLowerCase().trim() === reqSkill.toLowerCase().trim()
            )
          ).length;
          skillsMatchPercent = Math.round((matchingCount / shiftSkills.length) * 100);
        }

        return {
          ...app,
          profile: workerProfile,
          worker_score: null,
          skills_match_percent: skillsMatchPercent,
        };
      });

      appsWithData.sort((a, b) => (b.skills_match_percent || 0) - (a.skills_match_percent || 0));
      setApplications(appsWithData as Application[]);
    } catch (error) {
      console.error('Error fetching shift details:', error);
      toast({
        title: 'Error',
        description: 'Failed to load shift details.',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleApplicationAction = async (applicationId: string, action: 'approved' | 'rejected') => {
    setProcessingId(applicationId);

    try {
      await apiClient.post(`/shift-applications/${applicationId}/status`, { status: action });

      toast({
        title: action === 'approved' ? 'Application Approved' : 'Application Declined',
        description: 'The worker has been notified.',
      });

      fetchShiftDetails();
    } catch (error) {
      console.error('Error updating application:', error);
      toast({
        title: 'Error',
        description: getApiErrorMessage(error) || 'Failed to update application.',
        variant: 'destructive',
      });
    } finally {
      setProcessingId(null);
    }
  };

  // Calculate estimated hours for escrow dialog
  const calculateEstimatedHours = () => {
    if (!shift) return 0;
    const start = new Date(`1970-01-01T${shift.start_time}`);
    const end = new Date(`1970-01-01T${shift.end_time}`);
    let hours = (end.getTime() - start.getTime()) / (1000 * 60 * 60);
    if (hours < 0) hours += 24;
    return hours;
  };

  const handleStartChat = async (workerId: string) => {
    try {
      await apiClient.post('/conversations', {
        participant_id: workerId,
        shift_id: shift?.id,
      });
      sonnerToast.success('Conversation started');
      navigate('/employer/messages');
    } catch (error) {
      sonnerToast.error(getApiErrorMessage(error) || 'Failed to start conversation');
    }
  };

  const openWorkerProfile = (workerId: string) => {
    setSelectedWorkerId(workerId);
    setProfileModalOpen(true);
  };

  const handleCancelShift = async () => {
    if (!shift) return;

    try {
      await apiClient.put(`/shifts/${shift.id}`, { status: 'cancelled' });

      toast({
        title: 'Shift Cancelled',
        description: 'The shift has been cancelled. Assigned workers will be notified.',
      });

      navigate('/employer/shifts');
    } catch (error) {
      console.error('Error cancelling shift:', error);
      toast({
        title: 'Error',
        description: 'Failed to cancel shift.',
        variant: 'destructive',
      });
    }
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { 
      weekday: 'long', 
      month: 'long', 
      day: 'numeric',
      year: 'numeric'
    });
  };

  const formatTime = (timeStr: string) => {
    const [hours, minutes] = timeStr.split(':');
    const hour = parseInt(hours);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const hour12 = hour % 12 || 12;
    return `${hour12}:${minutes} ${ampm}`;
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'open': return 'bg-success/10 text-success';
      case 'filled': return 'bg-accent/10 text-accent';
      case 'in_progress': return 'bg-cta/10 text-cta';
      case 'completed': return 'bg-muted text-muted-foreground';
      case 'cancelled': return 'bg-destructive/10 text-destructive';
      default: return 'bg-secondary text-secondary-foreground';
    }
  };

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-accent" />
        </div>
      </DashboardLayout>
    );
  }

  if (!shift) {
    return (
      <DashboardLayout>
        <div className="text-center py-12">
          <h2 className="text-xl font-semibold">Shift not found</h2>
          <Button variant="outline" className="mt-4" onClick={() => navigate('/employer/shifts')}>
            Back to Shifts
          </Button>
        </div>
      </DashboardLayout>
    );
  }

  const pendingApplications = applications.filter(a => a.status === 'pending');
  const approvedApplications = applications.filter(a => a.status === 'approved');

  return (
    <DashboardLayout>
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate('/employer/shifts')}>
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div className="flex-1">
            <div className="flex items-center gap-3">
              <h1 className="font-display text-2xl lg:text-3xl font-bold text-foreground">
                {shift.title}
              </h1>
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
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm">
              <Edit className="w-4 h-4 mr-2" />
              Edit
            </Button>
            {/* Shift Completion Flow */}
            {user && (
              <ShiftCompletionFlow
                shiftId={shift.id}
                shiftTitle={shift.title}
                shiftStatus={shift.status}
                employerId={user.id}
                approvedWorkers={approvedApplications.map(app => ({
                  applicationId: app.id,
                  workerId: app.worker_id,
                  workerName: app.profile 
                    ? `${app.profile.first_name} ${app.profile.last_name}` 
                    : 'Worker',
                }))}
                onComplete={fetchShiftDetails}
              />
            )}
            {shift.status !== 'cancelled' && shift.status !== 'completed' && (
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="outline" size="sm" className="text-destructive">
                    <CancelIcon className="w-4 h-4 mr-2" />
                    Cancel Shift
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Cancel Shift?</AlertDialogTitle>
                    <AlertDialogDescription>
                      This will mark the shift as cancelled. The shift record will be preserved for auditing purposes. Any assigned workers will be notified.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Keep Shift</AlertDialogCancel>
                    <AlertDialogAction onClick={handleCancelShift} className="bg-destructive text-destructive-foreground">
                      Cancel Shift
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            )}
          </div>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Left Column - Shift Details */}
          <div className="lg:col-span-2 space-y-6">
            {/* Shift Info */}
            <Card>
              <CardHeader>
                <CardTitle>Shift Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-accent/10">
                      <Calendar className="w-5 h-5 text-accent" />
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Date</p>
                      <p className="font-medium">{formatDate(shift.shift_date)}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-accent/10">
                      <Clock className="w-5 h-5 text-accent" />
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Time</p>
                      <p className="font-medium">{formatTime(shift.start_time)} - {formatTime(shift.end_time)}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-accent/10">
                      <MapPin className="w-5 h-5 text-accent" />
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Location</p>
                      <p className="font-medium">{shift.location_address}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-success/10">
                      <DollarSign className="w-5 h-5 text-success" />
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Pay Rate</p>
                      <p className="font-medium">${shift.hourly_rate}/hr</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-primary/10">
                      <Users className="w-5 h-5 text-primary" />
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Workers</p>
                      <p className="font-medium">{shift.spots_filled} / {shift.spots_available} filled</p>
                    </div>
                  </div>
                </div>

                {shift.description && (
                  <div className="pt-4 border-t">
                    <h4 className="font-medium mb-2">Description</h4>
                    <p className="text-muted-foreground">{shift.description}</p>
                  </div>
                )}

                {shift.required_skills && shift.required_skills.length > 0 && (
                  <div className="pt-4 border-t">
                    <h4 className="font-medium mb-2">Required Skills</h4>
                    <div className="flex flex-wrap gap-2">
                      {shift.required_skills.map((skill) => (
                        <Badge key={skill} variant="secondary">{skill}</Badge>
                      ))}
                    </div>
                  </div>
                )}

                {shift.notes && (
                  <div className="pt-4 border-t">
                    <h4 className="font-medium mb-2">Additional Notes</h4>
                    <p className="text-muted-foreground">{shift.notes}</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Applications */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="w-5 h-5" />
                  Applications ({applications.length})
                </CardTitle>
                <CardDescription>
                  {pendingApplications.length} pending, {approvedApplications.length} approved
                </CardDescription>
              </CardHeader>
              <CardContent>
                {applications.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <Users className="w-12 h-12 mx-auto mb-3 opacity-50" />
                    <p>No applications yet</p>
                    <p className="text-sm">Use the broadcast system to notify workers</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {applications.map((application) => (
                      <div
                        key={application.id}
                        className={`flex items-center gap-4 p-4 rounded-lg border ${
                          application.status === 'approved' 
                            ? 'border-success/50 bg-success/5'
                            : application.status === 'rejected'
                            ? 'border-destructive/50 bg-destructive/5'
                            : 'border-border'
                        }`}
                      >
                        <Avatar 
                          className="h-12 w-12 cursor-pointer hover:ring-2 ring-primary transition-all"
                          onClick={() => openWorkerProfile(application.worker_id)}
                        >
                          <AvatarImage src={application.profile?.avatar_url || undefined} />
                          <AvatarFallback>
                            {application.profile?.first_name?.[0]}{application.profile?.last_name?.[0]}
                          </AvatarFallback>
                        </Avatar>
                        
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <button 
                              onClick={() => openWorkerProfile(application.worker_id)}
                              className="font-medium hover:text-primary transition-colors"
                            >
                              {application.profile?.first_name} {application.profile?.last_name}
                            </button>
                            {/* Skills Match Badge */}
                            <Badge 
                              className={`text-xs ${
                                (application.skills_match_percent || 0) >= 80 
                                  ? 'bg-success/10 text-success border-success/20' 
                                  : (application.skills_match_percent || 0) >= 50 
                                  ? 'bg-warning/10 text-warning border-warning/20'
                                  : 'bg-muted text-muted-foreground'
                              }`}
                            >
                              {application.skills_match_percent || 0}% skills match
                            </Badge>
                            {application.worker_score && (
                              <Badge variant="outline" className="text-xs">
                                {application.worker_score.reliability_score.toFixed(0)}% reliable
                              </Badge>
                            )}
                          </div>
                          <div className="flex items-center gap-3 text-sm text-muted-foreground">
                            {application.worker_score && (
                              <>
                                <span>⭐ {application.worker_score.avg_rating.toFixed(1)}</span>
                                <span>{application.worker_score.completed_shifts} shifts</span>
                              </>
                            )}
                            <span>Applied {new Date(application.applied_at).toLocaleDateString()}</span>
                          </div>
                          {application.profile?.skills && application.profile.skills.length > 0 && (
                            <div className="flex flex-wrap gap-1 mt-2">
                              {application.profile.skills.slice(0, 3).map((skill) => (
                                <Badge key={skill} variant="secondary" className="text-xs">
                                  {skill}
                                </Badge>
                              ))}
                              {application.profile.skills.length > 3 && (
                                <Badge variant="secondary" className="text-xs">
                                  +{application.profile.skills.length - 3} more
                                </Badge>
                              )}
                            </div>
                          )}
                        </div>

                        <div className="flex items-center gap-2">
                          {application.status === 'pending' ? (
                            <>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleApplicationAction(application.id, 'rejected')}
                                disabled={processingId === application.id}
                              >
                                {processingId === application.id ? (
                                  <Loader2 className="w-4 h-4 animate-spin" />
                                ) : (
                                  <XCircle className="w-4 h-4" />
                                )}
                              </Button>
                              <Button
                                size="sm"
                                onClick={() => handleApplicationAction(application.id, 'approved')}
                                disabled={processingId === application.id}
                              >
                                {processingId === application.id ? (
                                  <Loader2 className="w-4 h-4 animate-spin" />
                                ) : (
                                  <>
                                    <Shield className="w-4 h-4 mr-1" />
                                    Approve & Pay
                                  </>
                                )}
                              </Button>
                            </>
                          ) : (
                            <div className="flex items-center gap-2">
                              <Badge className={
                                application.status === 'approved' 
                                  ? 'bg-success/10 text-success' 
                                  : 'bg-destructive/10 text-destructive'
                              }>
                                {application.status}
                              </Badge>
                              {/* Rate Worker Button - only for approved workers on completed shifts */}
                              {application.status === 'approved' && shift.status === 'completed' && user && (
                                existingRatings.has(application.worker_id) ? (
                                  <Badge variant="outline" className="text-xs">
                                    <Star className="w-3 h-3 mr-1 fill-yellow-400 text-yellow-400" />
                                    Rated
                                  </Badge>
                                ) : (
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => {
                                      setRatingWorkerId(application.worker_id);
                                      setRatingWorkerName(
                                        application.profile 
                                          ? `${application.profile.first_name} ${application.profile.last_name}` 
                                          : 'Worker'
                                      );
                                    }}
                                  >
                                    <Star className="w-3 h-3 mr-1" />
                                    Rate
                                  </Button>
                                )
                              )}
                            </div>
                          )}
                          <Button 
                            size="sm" 
                            variant="ghost"
                            onClick={() => handleStartChat(application.worker_id)}
                          >
                            <MessageSquare className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Right Column - Broadcast Manager */}
          <div className="space-y-6">
            <BroadcastManager 
              shiftId={shift.id} 
              isUrgent={shift.is_urgent}
              onBroadcastComplete={fetchShiftDetails}
            />
          </div>
        </div>
      </div>

      {/* Worker Profile Modal */}
      {selectedWorkerId && (
        <WorkerProfileModal
          workerId={selectedWorkerId}
          open={profileModalOpen}
          onOpenChange={setProfileModalOpen}
          shiftId={shift.id}
        />
      )}

      {/* Rating Dialog */}
      {ratingWorkerId && user && (
        <RatingDialog
          open={!!ratingWorkerId}
          onOpenChange={(open) => {
            if (!open) setRatingWorkerId(null);
          }}
          shiftId={shift.id}
          shiftTitle={shift.title}
          workerId={ratingWorkerId}
          workerName={ratingWorkerName}
          employerId={user.id}
          onRatingComplete={() => {
            setRatingWorkerId(null);
            fetchShiftDetails();
          }}
        />
      )}

      {/* Escrow Approval Dialog */}
      {selectedApplication && shift && (
        <EscrowApprovalDialog
          open={escrowDialogOpen}
          onOpenChange={setEscrowDialogOpen}
          applicationId={selectedApplication.id}
          workerId={selectedApplication.worker_id}
          workerName={
            selectedApplication.profile 
              ? `${selectedApplication.profile.first_name} ${selectedApplication.profile.last_name}` 
              : 'Worker'
          }
          shiftId={shift.id}
          shiftTitle={shift.title}
          shiftDate={format(new Date(shift.shift_date), 'MMMM d, yyyy')}
          hourlyRate={shift.hourly_rate}
          estimatedHours={calculateEstimatedHours()}
          onSuccess={() => {
            setEscrowDialogOpen(false);
            setSelectedApplication(null);
            fetchShiftDetails();
          }}
        />
      )}
    </DashboardLayout>
  );
};

export default ShiftDetail;
