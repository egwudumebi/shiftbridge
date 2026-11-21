import { useState, useEffect } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { apiClient, getApiErrorMessage, unwrapData } from '@/api/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { Search, Star, Users, CheckCircle, TrendingUp, RefreshCw, Filter } from 'lucide-react';
import { WorkerScoreCard } from '@/components/workers/WorkerScoreCard';

interface WorkerWithScore {
  id: string;
  user_id: string;
  first_name: string;
  last_name: string;
  email: string;
  avatar_url: string | null;
  skills: string[];
  work_authorization: string | null;
  scores: {
    reliabilityScore: number;
    avgRating: number;
    completedShifts: number;
    noShows: number;
    lateCheckins: number;
    skillsMatchScore?: number;
    geoProximityScore?: number;
    overallScore: number;
  };
}

const EmployerWorkers = () => {
  const { user } = useAuth();
  const [workers, setWorkers] = useState<WorkerWithScore[]>([]);
  const [loading, setLoading] = useState(true);
  const [recalculating, setRecalculating] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'score' | 'rating' | 'reliability' | 'shifts'>('score');
  const [filterByRating, setFilterByRating] = useState<string>('all');

  useEffect(() => {
    if (user) {
      fetchWorkers();
    }
  }, [user]);

  const fetchWorkers = async () => {
    try {
      const workerData = unwrapData<WorkerWithScore[]>(await apiClient.get('/employer/workers')) || [];
      workerData.sort((a, b) => b.scores.overallScore - a.scores.overallScore);
      setWorkers(workerData);
    } catch (error) {
      console.error('Error fetching workers:', error);
      toast.error(getApiErrorMessage(error) || 'Failed to load workers');
    } finally {
      setLoading(false);
    }
  };

  const recalculateScores = async () => {
    setRecalculating(true);
    try {
      await apiClient.post('/employer/workers/recalculate');
      toast.success('Scores recalculated successfully');
      await fetchWorkers();
    } catch (error) {
      console.error('Error recalculating scores:', error);
      toast.error(getApiErrorMessage(error) || 'Failed to recalculate scores');
    } finally {
      setRecalculating(false);
    }
  };

  const filteredAndSortedWorkers = workers
    .filter(worker => {
      const fullName = `${worker.first_name} ${worker.last_name}`.toLowerCase();
      const skills = worker.skills.join(' ').toLowerCase();
      const query = searchQuery.toLowerCase();
      const matchesSearch = fullName.includes(query) || skills.includes(query) || worker.email.toLowerCase().includes(query);
      
      if (filterByRating === 'all') return matchesSearch;
      if (filterByRating === '4+') return matchesSearch && worker.scores.avgRating >= 4;
      if (filterByRating === '3+') return matchesSearch && worker.scores.avgRating >= 3;
      return matchesSearch;
    })
    .sort((a, b) => {
      switch (sortBy) {
        case 'score':
          return b.scores.overallScore - a.scores.overallScore;
        case 'rating':
          return b.scores.avgRating - a.scores.avgRating;
        case 'reliability':
          return b.scores.reliabilityScore - a.scores.reliabilityScore;
        case 'shifts':
          return b.scores.completedShifts - a.scores.completedShifts;
        default:
          return 0;
      }
    });

  const stats = {
    totalWorkers: workers.length,
    avgScore: workers.length > 0
      ? workers.reduce((sum, w) => sum + w.scores.overallScore, 0) / workers.length
      : 0,
    avgRating: workers.filter(w => w.scores.avgRating > 0).length > 0
      ? workers.filter(w => w.scores.avgRating > 0).reduce((sum, w) => sum + w.scores.avgRating, 0) / workers.filter(w => w.scores.avgRating > 0).length
      : 0,
    totalShiftsCompleted: workers.reduce((sum, w) => sum + w.scores.completedShifts, 0),
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Worker Rankings</h1>
            <p className="text-muted-foreground">View and compare workers based on performance metrics</p>
          </div>
          <Button 
            variant="outline" 
            onClick={recalculateScores}
            disabled={recalculating}
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${recalculating ? 'animate-spin' : ''}`} />
            {recalculating ? 'Calculating...' : 'Recalculate Scores'}
          </Button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Workers</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalWorkers}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Avg Score</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.avgScore.toFixed(1)}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Avg Rating</CardTitle>
              <Star className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.avgRating.toFixed(1)}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Shifts</CardTitle>
              <CheckCircle className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalShiftsCompleted}</div>
            </CardContent>
          </Card>
        </div>

        {/* Workers List */}
        <Card>
          <CardHeader>
            <CardTitle>All Workers</CardTitle>
            <CardDescription>Workers ranked by performance scores</CardDescription>
          </CardHeader>
          <CardContent>
            {/* Filters */}
            <div className="mb-6 flex flex-col sm:flex-row gap-4">
              <div className="relative flex-1 max-w-md">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search by name, email, or skills..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
              <div className="flex gap-2">
                <Select value={sortBy} onValueChange={(v) => setSortBy(v as typeof sortBy)}>
                  <SelectTrigger className="w-40">
                    <SelectValue placeholder="Sort by" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="score">Overall Score</SelectItem>
                    <SelectItem value="rating">Rating</SelectItem>
                    <SelectItem value="reliability">Reliability</SelectItem>
                    <SelectItem value="shifts">Completed Shifts</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={filterByRating} onValueChange={setFilterByRating}>
                  <SelectTrigger className="w-32">
                    <SelectValue placeholder="Filter" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Ratings</SelectItem>
                    <SelectItem value="4+">4+ Stars</SelectItem>
                    <SelectItem value="3+">3+ Stars</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {loading ? (
              <div className="flex justify-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
              </div>
            ) : filteredAndSortedWorkers.length === 0 ? (
              <div className="text-center py-8">
                <Users className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <p className="text-muted-foreground">No workers found</p>
                <p className="text-sm text-muted-foreground mt-1">
                  Workers will appear here once they apply to your shifts
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredAndSortedWorkers.map((worker, index) => (
                  <WorkerScoreCard
                    key={worker.id}
                    worker={worker}
                    scores={worker.scores}
                    rank={sortBy === 'score' ? index + 1 : undefined}
                  />
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default EmployerWorkers;
