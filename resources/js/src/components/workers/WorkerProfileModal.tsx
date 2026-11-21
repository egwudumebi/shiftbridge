import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { AvailabilityCalendar } from './AvailabilityCalendar';
import { VerifiedBadge } from './VerifiedBadge';
import { apiClient, getApiErrorMessage, unwrapData } from '@/api/client';
import { useAuth } from '@/contexts/AuthContext';
import { Star, Award, Briefcase, MapPin, Mail, Phone, Loader2, MessageCircle, Shield } from 'lucide-react';
import { toast } from 'sonner';

const WORK_AUTHORIZATION_LABELS: Record<string, string> = {
  citizen: 'Citizen',
  permanent_resident: 'Permanent Resident',
  work_visa: 'Work Visa',
  student_visa: 'Student Visa (with work permit)',
  temporary_work_permit: 'Temporary Work Permit',
  other: 'Other',
};

interface WorkerProfile {
  id: string;
  user_id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string | null;
  avatar_url: string | null;
  skills: string[] | null;
  certifications: string[] | null;
  bio: string | null;
  availability: Record<string, boolean> | null;
  is_verified: boolean;
  verification_status: string | null;
  work_authorization: string | null;
}

interface WorkerProfileModalProps {
  workerId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  shiftId?: string;
}

export const WorkerProfileModal = ({ workerId, open, onOpenChange, shiftId }: WorkerProfileModalProps) => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<WorkerProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [startingChat, setStartingChat] = useState(false);
  const [ratings, setRatings] = useState<{ avg: number; count: number }>({ avg: 0, count: 0 });
  const [completedShifts, setCompletedShifts] = useState(0);
  const [workerScore, setWorkerScore] = useState<{ reliability_score: number; avg_rating: number } | null>(null);

  useEffect(() => {
    if (open && workerId) {
      fetchWorkerData();
    }
  }, [open, workerId]);

  const fetchWorkerData = async () => {
    setLoading(true);
    try {
      const data = unwrapData<{
        profile: WorkerProfile;
        score: { reliability_score: number; avg_rating: number } | null;
        ratings: { avg: number; count: number };
        completed_shifts: number;
      }>(await apiClient.get(`/workers/${workerId}`));

      if (!data?.profile) {
        console.error('Profile not found for worker:', workerId);
        return;
      }
      setProfile(data.profile);
      setRatings({ avg: data.ratings?.avg || 0, count: data.ratings?.count || 0 });
      if (data.score) {
        setWorkerScore(data.score);
      }
      setCompletedShifts(data.completed_shifts || 0);
    } catch (error) {
      console.error('Error fetching worker data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleStartChat = async () => {
    if (!user || !workerId) return;
    
    setStartingChat(true);
    try {
      await apiClient.post('/conversations', {
        participant_id: workerId,
        shift_id: shiftId || null,
      });
      toast.success('Conversation started');
      onOpenChange(false);
      navigate('/employer/messages');
    } catch (error) {
      console.error('Error starting chat:', error);
      toast.error(getApiErrorMessage(error) || 'Failed to start conversation');
    } finally {
      setStartingChat(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Worker Profile</DialogTitle>
        </DialogHeader>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : profile ? (
          <div className="space-y-6">
            {/* Header with Avatar and Basic Info */}
            <div className="flex items-start gap-4">
              <Avatar className="h-20 w-20 border-2 border-primary/20">
                <AvatarImage src={profile.avatar_url || undefined} />
                <AvatarFallback className="text-xl bg-primary/10 text-primary">
                  {profile.first_name[0]}{profile.last_name[0]}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-xl font-bold">
                    {profile.first_name} {profile.last_name}
                  </h2>
                  <VerifiedBadge 
                    status={profile.verification_status} 
                    showLabel 
                  />
                </div>
                
                {/* Message Button - Prominent placement */}
                <Button 
                  onClick={handleStartChat}
                  disabled={startingChat}
                  className="mt-3 gap-2"
                  size="sm"
                >
                  {startingChat ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <MessageCircle className="h-4 w-4" />
                  )}
                  Message Worker
                </Button>
              </div>
            </div>

            <Separator />

            {/* Stats Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3 rounded-lg bg-yellow-500/10 border border-yellow-500/20 text-center">
                <div className="flex items-center justify-center gap-1">
                  <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                  <span className="text-lg font-bold text-foreground">
                    {workerScore ? workerScore.avg_rating.toFixed(1) : 'N/A'}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground mt-1">Rating</p>
                {ratings.count > 0 && (
                  <p className="text-xs text-muted-foreground">({ratings.count} reviews)</p>
                )}
              </div>

              <div className="p-3 rounded-lg bg-green-500/10 border border-green-500/20 text-center">
                <span className="text-lg font-bold text-foreground">
                  {workerScore ? `${workerScore.reliability_score.toFixed(0)}%` : 'N/A'}
                </span>
                <p className="text-xs text-muted-foreground mt-1">Reliability</p>
              </div>

              <div className="p-3 rounded-lg bg-primary/10 border border-primary/20 text-center">
                <span className="text-lg font-bold text-foreground">{completedShifts}</span>
                <p className="text-xs text-muted-foreground mt-1">Shifts Done</p>
              </div>

              <div className="p-3 rounded-lg bg-accent/10 border border-accent/20 text-center">
                <span className="text-lg font-bold text-foreground">
                  {profile.availability 
                    ? Object.values(profile.availability).filter(Boolean).length 
                    : 5}
                </span>
                <p className="text-xs text-muted-foreground mt-1">Days Available</p>
              </div>
            </div>

            {/* Contact Information */}
            <div className="p-4 rounded-lg bg-secondary/50 border">
              <h3 className="font-semibold mb-3 flex items-center gap-2">
                <Mail className="h-4 w-4 text-primary" />
                Contact Information
              </h3>
              <div className="grid sm:grid-cols-2 gap-3">
                <div className="flex items-center gap-2 text-sm">
                  <Mail className="h-4 w-4 text-muted-foreground" />
                  <a href={`mailto:${profile.email}`} className="text-primary hover:underline">
                    {profile.email}
                  </a>
                </div>
                {profile.phone ? (
                  <div className="flex items-center gap-2 text-sm">
                    <Phone className="h-4 w-4 text-muted-foreground" />
                    <a href={`tel:${profile.phone}`} className="text-primary hover:underline">
                      {profile.phone}
                    </a>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Phone className="h-4 w-4" />
                    <span>No phone provided</span>
                  </div>
                )}
              </div>
            </div>

            {/* Bio */}
            {profile.bio && (
              <div>
                <h3 className="font-semibold mb-2">About</h3>
                <p className="text-muted-foreground text-sm">{profile.bio}</p>
              </div>
            )}

            {/* Skills */}
            <div>
              <h3 className="font-semibold mb-3 flex items-center gap-2">
                <Briefcase className="h-4 w-4 text-primary" />
                Skills
              </h3>
              {profile.skills && profile.skills.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {profile.skills.map((skill, index) => (
                    <Badge key={index} variant="secondary" className="text-sm">
                      {skill}
                    </Badge>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">No skills listed</p>
              )}
            </div>

            {/* Certifications & Licenses */}
            <div>
              <h3 className="font-semibold mb-3 flex items-center gap-2">
                <Award className="h-4 w-4 text-primary" />
                Certifications & Licenses
              </h3>
              {profile.certifications && profile.certifications.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {profile.certifications.map((cert, index) => (
                    <Badge 
                      key={index} 
                      className="bg-primary/10 text-primary border-primary/20 text-sm"
                    >
                      {cert}
                    </Badge>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">No certifications listed</p>
              )}
            </div>

            {/* Work Authorization */}
            <div>
              <h3 className="font-semibold mb-3 flex items-center gap-2">
                <Shield className="h-4 w-4 text-primary" />
                Work Authorization
              </h3>
              {profile.work_authorization ? (
                <Badge className="bg-accent/10 text-accent border-accent/20 text-sm">
                  <Shield className="h-3 w-3 mr-1" />
                  {WORK_AUTHORIZATION_LABELS[profile.work_authorization] || profile.work_authorization}
                </Badge>
              ) : (
                <p className="text-sm text-muted-foreground">Not specified</p>
              )}
            </div>

            {/* Availability Calendar */}
            <div>
              <AvailabilityCalendar 
                availability={profile.availability} 
                showTitle={true}
              />
            </div>
          </div>
        ) : (
          <div className="text-center py-8 text-muted-foreground">
            <p>Worker profile not found</p>
            <p className="text-sm mt-2">The worker may not have completed their profile yet.</p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default WorkerProfileModal;
