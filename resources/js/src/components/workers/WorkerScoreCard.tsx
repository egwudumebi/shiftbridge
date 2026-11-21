import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Progress } from '@/components/ui/progress';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { 
  Star, 
  MapPin, 
  Shield, 
  Target, 
  TrendingUp,
  Clock,
  AlertTriangle,
  CheckCircle
} from 'lucide-react';
import { VerifiedBadge } from './VerifiedBadge';

interface WorkerScore {
  reliabilityScore: number;
  avgRating: number;
  completedShifts: number;
  noShows: number;
  lateCheckins: number;
  skillsMatchScore?: number;
  geoProximityScore?: number;
  overallScore: number;
  distanceMiles?: number;
}

interface WorkerProfile {
  id: string;
  user_id: string;
  first_name: string;
  last_name: string;
  email: string;
  avatar_url: string | null;
  skills: string[];
  work_authorization?: string | null;
  verification_status?: string | null;
}

interface WorkerScoreCardProps {
  worker: WorkerProfile;
  scores: WorkerScore;
  rank?: number;
  onMessage?: () => void;
  onViewProfile?: () => void;
}

const getScoreColor = (score: number): string => {
  if (score >= 80) return 'text-green-600';
  if (score >= 60) return 'text-yellow-600';
  if (score >= 40) return 'text-orange-600';
  return 'text-red-600';
};

const getProgressColor = (score: number): string => {
  if (score >= 80) return 'bg-green-500';
  if (score >= 60) return 'bg-yellow-500';
  if (score >= 40) return 'bg-orange-500';
  return 'bg-red-500';
};

const getRankBadge = (rank: number) => {
  if (rank === 1) return { color: 'bg-yellow-500', text: '🥇 #1' };
  if (rank === 2) return { color: 'bg-gray-400', text: '🥈 #2' };
  if (rank === 3) return { color: 'bg-amber-600', text: '🥉 #3' };
  return { color: 'bg-muted', text: `#${rank}` };
};

export const WorkerScoreCard = ({ 
  worker, 
  scores, 
  rank,
  onMessage,
  onViewProfile 
}: WorkerScoreCardProps) => {
  const rankBadge = rank ? getRankBadge(rank) : null;

  return (
    <Card className="hover:shadow-md transition-shadow relative overflow-hidden">
      {rank && rank <= 3 && (
        <div className="absolute top-0 right-0 w-16 h-16 overflow-hidden">
          <div className={`${rank === 1 ? 'bg-yellow-500' : rank === 2 ? 'bg-gray-400' : 'bg-amber-600'} text-white text-xs font-bold py-1 text-center transform rotate-45 translate-x-4 translate-y-3 w-20`}>
            #{rank}
          </div>
        </div>
      )}
      
      <CardContent className="pt-6">
        <div className="flex items-start gap-4">
          <div className="relative">
            <Avatar className="h-14 w-14 border-2 border-background shadow">
              <AvatarImage src={worker.avatar_url || undefined} />
              <AvatarFallback className="text-lg">
                {worker.first_name[0]}{worker.last_name[0]}
              </AvatarFallback>
            </Avatar>
            {rankBadge && rank && rank > 3 && (
              <Badge 
                className={`absolute -bottom-1 -right-1 ${rankBadge.color} text-white text-[10px] px-1.5`}
              >
                {rankBadge.text}
              </Badge>
            )}
          </div>
          
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-semibold truncate">
                {worker.first_name} {worker.last_name}
              </h3>
              <VerifiedBadge status={worker.verification_status} />
              {worker.work_authorization && (
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger>
                      <Badge variant="outline" className="text-[10px]">
                        {worker.work_authorization === 'us_citizen' ? 'US Citizen' : 
                         worker.work_authorization === 'permanent_resident' ? 'PR' :
                         worker.work_authorization === 'work_visa' ? 'Visa' : 'Other'}
                      </Badge>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>Work Authorization: {worker.work_authorization.replace('_', ' ')}</p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              )}
            </div>
            
            <div className="flex items-center gap-3 mt-1 text-sm text-muted-foreground">
              {scores.avgRating > 0 && (
                <div className="flex items-center gap-1">
                  <Star className="h-3.5 w-3.5 fill-yellow-400 text-yellow-400" />
                  <span>{scores.avgRating.toFixed(1)}</span>
                </div>
              )}
              <div className="flex items-center gap-1">
                <CheckCircle className="h-3.5 w-3.5" />
                <span>{scores.completedShifts} shifts</span>
              </div>
            </div>
          </div>

          {/* Overall Score Circle */}
          <div className="text-center">
            <div className={`text-2xl font-bold ${getScoreColor(scores.overallScore)}`}>
              {Math.round(scores.overallScore)}
            </div>
            <div className="text-[10px] text-muted-foreground uppercase tracking-wide">Score</div>
          </div>
        </div>

        {/* Score Breakdown */}
        <div className="mt-4 space-y-2">
          <TooltipProvider>
            {/* Reliability Score */}
            <div className="flex items-center gap-2">
              <Tooltip>
                <TooltipTrigger className="flex items-center gap-1.5 w-24 text-xs text-muted-foreground">
                  <Shield className="h-3.5 w-3.5" />
                  <span>Reliability</span>
                </TooltipTrigger>
                <TooltipContent>
                  <div className="text-sm">
                    <p className="font-medium">Reliability Score</p>
                    <p>Based on attendance, no-shows ({scores.noShows}), and late check-ins ({scores.lateCheckins})</p>
                  </div>
                </TooltipContent>
              </Tooltip>
              <div className="flex-1">
                <Progress 
                  value={scores.reliabilityScore} 
                  className="h-2"
                />
              </div>
              <span className={`text-xs font-medium w-10 text-right ${getScoreColor(scores.reliabilityScore)}`}>
                {Math.round(scores.reliabilityScore)}%
              </span>
            </div>

            {/* Skills Match Score */}
            {scores.skillsMatchScore !== undefined && (
              <div className="flex items-center gap-2">
                <Tooltip>
                  <TooltipTrigger className="flex items-center gap-1.5 w-24 text-xs text-muted-foreground">
                    <Target className="h-3.5 w-3.5" />
                    <span>Skills Match</span>
                  </TooltipTrigger>
                  <TooltipContent>
                    <div className="text-sm">
                      <p className="font-medium">Skills Match Score</p>
                      <p>How well worker's skills match the shift requirements</p>
                    </div>
                  </TooltipContent>
                </Tooltip>
                <div className="flex-1">
                  <Progress 
                    value={scores.skillsMatchScore} 
                    className="h-2"
                  />
                </div>
                <span className={`text-xs font-medium w-10 text-right ${getScoreColor(scores.skillsMatchScore)}`}>
                  {Math.round(scores.skillsMatchScore)}%
                </span>
              </div>
            )}

            {/* Geo-Proximity Score */}
            {scores.geoProximityScore !== undefined && (
              <div className="flex items-center gap-2">
                <Tooltip>
                  <TooltipTrigger className="flex items-center gap-1.5 w-24 text-xs text-muted-foreground">
                    <MapPin className="h-3.5 w-3.5" />
                    <span>Proximity</span>
                  </TooltipTrigger>
                  <TooltipContent>
                    <div className="text-sm">
                      <p className="font-medium">Geo-Proximity Score</p>
                      <p>Distance from shift location{scores.distanceMiles ? `: ${scores.distanceMiles.toFixed(1)} miles` : ''}</p>
                    </div>
                  </TooltipContent>
                </Tooltip>
                <div className="flex-1">
                  <Progress 
                    value={scores.geoProximityScore} 
                    className="h-2"
                  />
                </div>
                <span className={`text-xs font-medium w-10 text-right ${getScoreColor(scores.geoProximityScore)}`}>
                  {Math.round(scores.geoProximityScore)}%
                </span>
              </div>
            )}

            {/* Rating Score */}
            <div className="flex items-center gap-2">
              <Tooltip>
                <TooltipTrigger className="flex items-center gap-1.5 w-24 text-xs text-muted-foreground">
                  <Star className="h-3.5 w-3.5" />
                  <span>Rating</span>
                </TooltipTrigger>
                <TooltipContent>
                  <div className="text-sm">
                    <p className="font-medium">Average Rating</p>
                    <p>{scores.avgRating > 0 ? `${scores.avgRating.toFixed(1)} out of 5 stars` : 'No ratings yet'}</p>
                  </div>
                </TooltipContent>
              </Tooltip>
              <div className="flex-1">
                <Progress 
                  value={scores.avgRating > 0 ? (scores.avgRating / 5) * 100 : 50} 
                  className="h-2"
                />
              </div>
              <span className={`text-xs font-medium w-10 text-right ${getScoreColor(scores.avgRating > 0 ? (scores.avgRating / 5) * 100 : 50)}`}>
                {scores.avgRating > 0 ? scores.avgRating.toFixed(1) : 'N/A'}
              </span>
            </div>
          </TooltipProvider>
        </div>

        {/* Skills */}
        {worker.skills.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-4">
            {worker.skills.slice(0, 4).map((skill, index) => (
              <Badge key={index} variant="secondary" className="text-xs">
                {skill}
              </Badge>
            ))}
            {worker.skills.length > 4 && (
              <Badge variant="outline" className="text-xs">
                +{worker.skills.length - 4}
              </Badge>
            )}
          </div>
        )}

        {/* Warning indicators */}
        {(scores.noShows > 0 || scores.lateCheckins > 2) && (
          <div className="mt-3 flex gap-2">
            {scores.noShows > 0 && (
              <div className="flex items-center gap-1 text-xs text-destructive">
                <AlertTriangle className="h-3 w-3" />
                <span>{scores.noShows} no-show{scores.noShows > 1 ? 's' : ''}</span>
              </div>
            )}
            {scores.lateCheckins > 2 && (
              <div className="flex items-center gap-1 text-xs text-orange-600">
                <Clock className="h-3 w-3" />
                <span>{scores.lateCheckins} late</span>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
};
