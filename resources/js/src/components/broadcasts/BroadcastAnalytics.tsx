import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { apiClient, unwrapData } from '@/api/client';
import { 
  Radio, 
  Users, 
  TrendingUp, 
  Clock,
  CheckCircle,
  BarChart3
} from 'lucide-react';

interface BroadcastStats {
  totalBroadcasts: number;
  totalNotifications: number;
  averageWaveToFill: number;
  conversionRate: number;
  waveBreakdown: {
    wave1: number;
    wave2: number;
    wave3: number;
  };
}

export const BroadcastAnalytics = () => {
  const [stats, setStats] = useState<BroadcastStats>({
    totalBroadcasts: 0,
    totalNotifications: 0,
    averageWaveToFill: 0,
    conversionRate: 0,
    waveBreakdown: { wave1: 0, wave2: 0, wave3: 0 },
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const fetchAnalytics = async () => {
    try {
      const data = unwrapData<BroadcastStats>(await apiClient.get('/broadcasts'));
      if (data) {
        setStats(data);
      }
    } catch (error) {
      console.error('Error fetching analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  const totalWaveNotifications = 
    stats.waveBreakdown.wave1 + 
    stats.waveBreakdown.wave2 + 
    stats.waveBreakdown.wave3;

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Broadcasts</CardTitle>
            <Radio className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalBroadcasts}</div>
            <p className="text-xs text-muted-foreground">Shift broadcasts sent</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Workers Notified</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalNotifications}</div>
            <p className="text-xs text-muted-foreground">Total notifications sent</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg. Wave to Fill</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {stats.averageWaveToFill > 0 ? stats.averageWaveToFill.toFixed(1) : '-'}
            </div>
            <p className="text-xs text-muted-foreground">Lower is better</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Conversion Rate</CardTitle>
            <CheckCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.conversionRate.toFixed(1)}%</div>
            <p className="text-xs text-muted-foreground">Notifications to applications</p>
          </CardContent>
        </Card>
      </div>

      {/* Wave Breakdown */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5" />
            Wave Breakdown
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="bg-yellow-500/10 text-yellow-600 border-yellow-500/30">
                    Wave 1
                  </Badge>
                  <span className="text-sm text-muted-foreground">Top 20% workers</span>
                </div>
                <span className="font-medium">{stats.waveBreakdown.wave1}</span>
              </div>
              <Progress 
                value={totalWaveNotifications > 0 
                  ? (stats.waveBreakdown.wave1 / totalWaveNotifications) * 100 
                  : 0} 
                className="h-2"
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="bg-blue-500/10 text-blue-600 border-blue-500/30">
                    Wave 2
                  </Badge>
                  <span className="text-sm text-muted-foreground">Expanded pool</span>
                </div>
                <span className="font-medium">{stats.waveBreakdown.wave2}</span>
              </div>
              <Progress 
                value={totalWaveNotifications > 0 
                  ? (stats.waveBreakdown.wave2 / totalWaveNotifications) * 100 
                  : 0} 
                className="h-2"
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="bg-green-500/10 text-green-600 border-green-500/30">
                    Wave 3
                  </Badge>
                  <span className="text-sm text-muted-foreground">All eligible</span>
                </div>
                <span className="font-medium">{stats.waveBreakdown.wave3}</span>
              </div>
              <Progress 
                value={totalWaveNotifications > 0 
                  ? (stats.waveBreakdown.wave3 / totalWaveNotifications) * 100 
                  : 0} 
                className="h-2"
              />
            </div>
          </div>

          <div className="pt-4 border-t">
            <p className="text-sm text-muted-foreground">
              Wave 1 targets high-performing workers first, increasing fill rates by up to 40%. 
              Progressive waves ensure maximum reach while prioritizing quality matches.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
