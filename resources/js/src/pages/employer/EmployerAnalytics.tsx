import { useState, useEffect } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { apiClient, getApiErrorMessage, unwrapData } from '@/api/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line } from 'recharts';
import { TrendingUp, DollarSign, Users, Briefcase, Calendar, Clock } from 'lucide-react';

interface ShiftData {
  id: string;
  title: string;
  shift_date: string;
  hourly_rate: number;
  status: string;
  spots_available: number;
  spots_filled: number;
  start_time: string;
  end_time: string;
}

const EmployerAnalytics = () => {
  const { user } = useAuth();
  const [shifts, setShifts] = useState<ShiftData[]>([]);
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState('30');

  useEffect(() => {
    if (user) {
      fetchData();
    }
  }, [user, timeRange]);

  const fetchData = async () => {
    try {
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - parseInt(timeRange));

      const data = unwrapData<ShiftData[]>(await apiClient.get('/shifts', {
        params: { from_date: startDate.toISOString().slice(0, 10) },
      })) || [];
      setShifts(data);
    } catch (error) {
      console.error('Error fetching analytics:', error);
      toast.error(getApiErrorMessage(error) || 'Failed to load analytics data');
    } finally {
      setLoading(false);
    }
  };

  // Calculate stats
  const totalShifts = shifts.length;
  const completedShifts = shifts.filter(s => s.status === 'completed').length;
  const totalSpots = shifts.reduce((sum, s) => sum + s.spots_available, 0);
  const filledSpots = shifts.reduce((sum, s) => sum + s.spots_filled, 0);
  const fillRate = totalSpots > 0 ? (filledSpots / totalSpots) * 100 : 0;
  
  // Calculate total spending
  const totalSpending = shifts.reduce((sum, s) => {
    const startHour = parseInt(s.start_time?.split(':')[0] || '0');
    const endHour = parseInt(s.end_time?.split(':')[0] || '0');
    const duration = endHour > startHour ? endHour - startHour : 8;
    return sum + (s.hourly_rate * duration * s.spots_filled);
  }, 0);

  // Status distribution for pie chart
  const statusCounts = shifts.reduce((acc, s) => {
    acc[s.status] = (acc[s.status] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const statusData = Object.entries(statusCounts).map(([name, value]) => ({
    name: name.charAt(0).toUpperCase() + name.slice(1).replace('_', ' '),
    value,
  }));

  const COLORS = ['hsl(var(--primary))', 'hsl(var(--chart-2))', 'hsl(var(--chart-3))', 'hsl(var(--chart-4))', 'hsl(var(--chart-5))'];

  // Weekly shift data
  const weeklyData = shifts.reduce((acc, s) => {
    const date = new Date(s.shift_date);
    const week = `Week ${Math.ceil(date.getDate() / 7)}`;
    const existing = acc.find(d => d.week === week);
    if (existing) {
      existing.shifts += 1;
      existing.filled += s.spots_filled;
    } else {
      acc.push({ week, shifts: 1, filled: s.spots_filled });
    }
    return acc;
  }, [] as { week: string; shifts: number; filled: number }[]);

  // Spending by day
  const dailySpending = shifts.reduce((acc, s) => {
    const date = new Date(s.shift_date).toLocaleDateString('en-US', { weekday: 'short' });
    const startHour = parseInt(s.start_time?.split(':')[0] || '0');
    const endHour = parseInt(s.end_time?.split(':')[0] || '0');
    const duration = endHour > startHour ? endHour - startHour : 8;
    const cost = s.hourly_rate * duration * s.spots_filled;
    
    const existing = acc.find(d => d.day === date);
    if (existing) {
      existing.amount += cost;
    } else {
      acc.push({ day: date, amount: cost });
    }
    return acc;
  }, [] as { day: string; amount: number }[]);

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold">Analytics</h1>
            <p className="text-muted-foreground">Track your shift performance and spending</p>
          </div>
          <Select value={timeRange} onValueChange={setTimeRange}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Select time range" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7">Last 7 days</SelectItem>
              <SelectItem value="30">Last 30 days</SelectItem>
              <SelectItem value="90">Last 90 days</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Shifts</CardTitle>
              <Briefcase className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{totalShifts}</div>
              <p className="text-xs text-muted-foreground">{completedShifts} completed</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Fill Rate</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{fillRate.toFixed(0)}%</div>
              <p className="text-xs text-muted-foreground">{filledSpots}/{totalSpots} spots filled</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Est. Spending</CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">${totalSpending.toFixed(0)}</div>
              <p className="text-xs text-muted-foreground">For filled shifts</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Avg Rate</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                ${shifts.length > 0 ? (shifts.reduce((sum, s) => sum + s.hourly_rate, 0) / shifts.length).toFixed(2) : '0'}/hr
              </div>
              <p className="text-xs text-muted-foreground">Hourly rate</p>
            </CardContent>
          </Card>
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Shift Activity</CardTitle>
              <CardDescription>Shifts posted and filled by week</CardDescription>
            </CardHeader>
            <CardContent>
              {weeklyData.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={weeklyData}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis dataKey="week" className="text-xs" />
                    <YAxis className="text-xs" />
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: 'hsl(var(--background))',
                        border: '1px solid hsl(var(--border))',
                        borderRadius: '8px'
                      }}
                    />
                    <Bar dataKey="shifts" name="Posted" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="filled" name="Filled" fill="hsl(var(--chart-2))" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-[300px] flex items-center justify-center text-muted-foreground">
                  No shift data available
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Shift Status</CardTitle>
              <CardDescription>Distribution by status</CardDescription>
            </CardHeader>
            <CardContent>
              {statusData.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={statusData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={100}
                      paddingAngle={5}
                      dataKey="value"
                      label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    >
                      {statusData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: 'hsl(var(--background))',
                        border: '1px solid hsl(var(--border))',
                        borderRadius: '8px'
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-[300px] flex items-center justify-center text-muted-foreground">
                  No status data available
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Spending Chart */}
        <Card>
          <CardHeader>
            <CardTitle>Spending by Day</CardTitle>
            <CardDescription>Estimated labor costs distribution</CardDescription>
          </CardHeader>
          <CardContent>
            {dailySpending.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={dailySpending}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis dataKey="day" className="text-xs" />
                  <YAxis className="text-xs" tickFormatter={(value) => `$${value}`} />
                  <Tooltip 
                    formatter={(value: number) => [`$${value.toFixed(2)}`, 'Spending']}
                    contentStyle={{ 
                      backgroundColor: 'hsl(var(--background))',
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '8px'
                    }}
                  />
                  <Line 
                    type="monotone" 
                    dataKey="amount" 
                    stroke="hsl(var(--primary))" 
                    strokeWidth={2}
                    dot={{ fill: 'hsl(var(--primary))' }}
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[300px] flex items-center justify-center text-muted-foreground">
                No spending data available
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default EmployerAnalytics;
