import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { apiClient, getApiErrorMessage, unwrapData } from '@/api/client';
import { toast } from 'sonner';
import { 
  Radio, 
  Users, 
  Zap, 
  Clock, 
  CheckCircle, 
  XCircle,
  ChevronRight,
  Loader2,
  Info
} from 'lucide-react';

interface BroadcastManagerProps {
  shiftId: string;
  isUrgent?: boolean;
  onBroadcastComplete?: () => void;
}

interface BroadcastData {
  id: string;
  current_wave: number;
  wave1_sent_at: string | null;
  wave2_sent_at: string | null;
  wave3_sent_at: string | null;
  wave1_count: number;
  wave2_count: number;
  wave3_count: number;
  auto_progress: boolean;
  wave_interval_hours: number;
  status: string;
}

const WAVE_INFO = [
  {
    wave: 1,
    title: 'Wave 1 - Top Performers',
    description: 'Top 20% of workers based on reliability, skills match, and ratings',
    icon: Zap,
    color: 'text-yellow-500',
    bgColor: 'bg-yellow-500/10',
  },
  {
    wave: 2,
    title: 'Wave 2 - Expanded Pool',
    description: 'Next 40% of workers with good match scores',
    icon: Users,
    color: 'text-blue-500',
    bgColor: 'bg-blue-500/10',
  },
  {
    wave: 3,
    title: 'Wave 3 - All Eligible',
    description: 'All remaining eligible workers in the area',
    icon: Radio,
    color: 'text-green-500',
    bgColor: 'bg-green-500/10',
  },
];

export const BroadcastManager = ({ shiftId, isUrgent, onBroadcastComplete }: BroadcastManagerProps) => {
  const [broadcast, setBroadcast] = useState<BroadcastData | null>(null);
  const [loading, setLoading] = useState(true);
  const [broadcasting, setBroadcasting] = useState(false);
  const [autoProgress, setAutoProgress] = useState(true);

  useEffect(() => {
    fetchBroadcast();
  }, [shiftId]);

  const fetchBroadcast = async () => {
    try {
      const data = unwrapData<BroadcastData>(await apiClient.get(`/shifts/${shiftId}/broadcast`));
      setBroadcast(data);
      if (data) {
        setAutoProgress(data.auto_progress);
      }
    } catch (error) {
      console.error('Error fetching broadcast:', error);
    } finally {
      setLoading(false);
    }
  };

  const startBroadcast = async (waveNumber?: number) => {
    setBroadcasting(true);
    try {
      const result = unwrapData<{ wave: number; workersNotified: number; status: string }>(
        await apiClient.post(`/shifts/${shiftId}/broadcast`, {
          waveNumber: waveNumber || 1,
          auto_progress: autoProgress,
        })
      );
      toast.success(`Wave ${result?.wave} broadcast sent to ${result?.workersNotified} workers`);
      
      await fetchBroadcast();
      
      if (result?.status === 'completed') {
        onBroadcastComplete?.();
      }
    } catch (error: any) {
      console.error('Broadcast error:', error);
      toast.error(getApiErrorMessage(error) || error.message || 'Failed to send broadcast');
    } finally {
      setBroadcasting(false);
    }
  };

  const progressToNextWave = async () => {
    if (!broadcast) return;
    const nextWave = broadcast.current_wave + 1;
    if (nextWave > 3) {
      toast.info('All waves have been sent');
      return;
    }
    await startBroadcast(nextWave);
  };

  const cancelBroadcast = async () => {
    try {
      await apiClient.post(`/shifts/${shiftId}/broadcast/cancel`); 
      toast.success('Broadcast cancelled');
      await fetchBroadcast();
    } catch (error: any) {
      toast.error(error.message || 'Failed to cancel broadcast');
    }
  };

  const toggleAutoProgress = async (enabled: boolean) => {
    setAutoProgress(enabled);
    if (broadcast) {
      await apiClient.put(`/shifts/${shiftId}/broadcast`, { auto_progress: enabled });
    }
  };

  const getTotalNotified = () => {
    if (!broadcast) return 0;
    return broadcast.wave1_count + broadcast.wave2_count + broadcast.wave3_count;
  };

  const getWaveStatus = (waveNum: number) => {
    if (!broadcast) return 'pending';
    if (waveNum === 1 && broadcast.wave1_sent_at) return 'sent';
    if (waveNum === 2 && broadcast.wave2_sent_at) return 'sent';
    if (waveNum === 3 && broadcast.wave3_sent_at) return 'sent';
    if (broadcast.current_wave === waveNum && broadcast.status === 'active') return 'current';
    return 'pending';
  };

  const getWaveCount = (waveNum: number) => {
    if (!broadcast) return 0;
    if (waveNum === 1) return broadcast.wave1_count;
    if (waveNum === 2) return broadcast.wave2_count;
    if (waveNum === 3) return broadcast.wave3_count;
    return 0;
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-8">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Radio className="h-5 w-5 text-primary" />
            <CardTitle>Shift Broadcast</CardTitle>
            {isUrgent && (
              <Badge variant="destructive" className="ml-2">
                <Zap className="h-3 w-3 mr-1" />
                Urgent
              </Badge>
            )}
          </div>
          {broadcast && broadcast.status !== 'cancelled' && (
            <Badge variant={broadcast.status === 'completed' ? 'default' : 'secondary'}>
              {broadcast.status === 'completed' ? 'Completed' : 'Active'}
            </Badge>
          )}
        </div>
        <CardDescription>
          Notify workers in waves based on their match score and availability
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Wave Progress */}
        <div className="space-y-4">
          {WAVE_INFO.map((wave, index) => {
            const status = getWaveStatus(wave.wave);
            const count = getWaveCount(wave.wave);
            const Icon = wave.icon;

            return (
              <div
                key={wave.wave}
                className={`relative flex items-start gap-4 p-4 rounded-lg border transition-all ${
                  status === 'sent' 
                    ? 'border-green-500/50 bg-green-500/5' 
                    : status === 'current'
                    ? 'border-primary/50 bg-primary/5'
                    : 'border-border bg-muted/30'
                }`}
              >
                <div className={`flex-shrink-0 p-2 rounded-full ${wave.bgColor}`}>
                  <Icon className={`h-5 w-5 ${wave.color}`} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h4 className="font-medium">{wave.title}</h4>
                    {status === 'sent' && (
                      <CheckCircle className="h-4 w-4 text-green-500" />
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground mt-1">{wave.description}</p>
                  {status === 'sent' && (
                    <p className="text-sm text-green-600 dark:text-green-400 mt-2">
                      <Users className="h-3.5 w-3.5 inline mr-1" />
                      {count} workers notified
                    </p>
                  )}
                </div>
                {status === 'pending' && broadcast && broadcast.current_wave < wave.wave && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => startBroadcast(wave.wave)}
                    disabled={broadcasting || broadcast.status === 'cancelled'}
                  >
                    {broadcasting ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <>
                        Send <ChevronRight className="h-4 w-4 ml-1" />
                      </>
                    )}
                  </Button>
                )}
                {index < WAVE_INFO.length - 1 && (
                  <div className="absolute left-7 top-16 w-0.5 h-4 bg-border" />
                )}
              </div>
            );
          })}
        </div>

        {/* Summary Stats */}
        {broadcast && getTotalNotified() > 0 && (
          <div className="grid grid-cols-3 gap-4 p-4 bg-muted/50 rounded-lg">
            <div className="text-center">
              <p className="text-2xl font-bold text-primary">{getTotalNotified()}</p>
              <p className="text-xs text-muted-foreground">Total Notified</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold">{broadcast.current_wave}</p>
              <p className="text-xs text-muted-foreground">Waves Sent</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-green-500">
                {broadcast.status === 'completed' ? '100%' : `${Math.round((broadcast.current_wave / 3) * 100)}%`}
              </p>
              <p className="text-xs text-muted-foreground">Progress</p>
            </div>
          </div>
        )}

        {/* Auto Progress Toggle */}
        <div className="flex items-center justify-between p-4 bg-muted/30 rounded-lg">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-muted-foreground" />
            <div>
              <Label htmlFor="auto-progress" className="font-medium">Auto-progress waves</Label>
              <p className="text-xs text-muted-foreground">Automatically send next wave after 2 hours</p>
            </div>
          </div>
          <Switch
            id="auto-progress"
            checked={autoProgress}
            onCheckedChange={toggleAutoProgress}
            disabled={broadcast?.status === 'completed' || broadcast?.status === 'cancelled'}
          />
        </div>

        {/* Action Buttons */}
        <div className="flex gap-3">
          {!broadcast ? (
            <Button 
              className="flex-1" 
              onClick={() => startBroadcast(1)}
              disabled={broadcasting}
            >
              {broadcasting ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Broadcasting...
                </>
              ) : (
                <>
                  <Radio className="h-4 w-4 mr-2" />
                  Start Broadcast
                </>
              )}
            </Button>
          ) : broadcast.status === 'active' && broadcast.current_wave < 3 ? (
            <>
              <Button 
                className="flex-1" 
                onClick={progressToNextWave}
                disabled={broadcasting}
              >
                {broadcasting ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Sending...
                  </>
                ) : (
                  <>
                    Send Wave {broadcast.current_wave + 1}
                    <ChevronRight className="h-4 w-4 ml-1" />
                  </>
                )}
              </Button>
              <Button 
                variant="outline" 
                onClick={cancelBroadcast}
              >
                <XCircle className="h-4 w-4 mr-2" />
                Cancel
              </Button>
            </>
          ) : broadcast.status === 'completed' ? (
            <div className="flex items-center gap-2 text-green-600 dark:text-green-400">
              <CheckCircle className="h-5 w-5" />
              <span className="font-medium">All waves completed</span>
            </div>
          ) : broadcast.status === 'cancelled' ? (
            <div className="flex items-center gap-2 text-muted-foreground">
              <XCircle className="h-5 w-5" />
              <span>Broadcast cancelled</span>
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => startBroadcast(1)}
                className="ml-auto"
              >
                Restart
              </Button>
            </div>
          ) : null}
        </div>

        {/* Info Tooltip */}
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <div className="flex items-center gap-1 text-xs text-muted-foreground cursor-help">
                <Info className="h-3 w-3" />
                <span>How does broadcast scoring work?</span>
              </div>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="max-w-xs">
              <p className="text-sm">
                Workers are scored based on reliability (40%), skills match (30%), 
                ratings (20%), and experience (10%). Higher scoring workers are 
                notified first for better fill rates.
              </p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </CardContent>
    </Card>
  );
};
