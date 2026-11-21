import { useState, useEffect } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { apiClient, getApiErrorMessage, unwrapData } from '@/api/client';
import { toast } from 'sonner';
import { MapPin, Search, Building, TrendingUp, Users, Briefcase } from 'lucide-react';

interface LocationData {
  address: string;
  shiftCount: number;
  totalEarnings: number;
  avgHourlyRate: number;
}

const AdminLocations = () => {
  const [locations, setLocations] = useState<LocationData[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    fetchLocations();
  }, []);

  const fetchLocations = async () => {
    try {
      const [locationShifts, allShifts] = await Promise.all([
        unwrapData<Array<{
          location_address?: string;
          hourly_rate?: number;
          start_time?: string;
          end_time?: string;
        }>>(await apiClient.get('/admin/locations')) || [],
        unwrapData<Array<{
          location_address?: string;
          hourly_rate?: number;
          start_time?: string;
          end_time?: string;
        }>>(await apiClient.get('/shifts')) || [],
      ]);

      const shifts = allShifts.length > 0 ? allShifts : locationShifts;

      const locationMap = new Map<string, { count: number; totalRate: number; totalEarnings: number }>();

      shifts.forEach((shift) => {
        const address = shift.location_address || 'Unknown Location';
        const current = locationMap.get(address) || { count: 0, totalRate: 0, totalEarnings: 0 };

        const startHour = parseInt(shift.start_time?.split(':')[0] || '0');
        const endHour = parseInt(shift.end_time?.split(':')[0] || '0');
        const duration = endHour > startHour ? endHour - startHour : 8;
        const rate = Number(shift.hourly_rate || 0);
        const earnings = rate * duration;

        locationMap.set(address, {
          count: current.count + 1,
          totalRate: current.totalRate + rate,
          totalEarnings: current.totalEarnings + earnings,
        });
      });

      const locationData: LocationData[] = Array.from(locationMap.entries()).map(([address, data]) => ({
        address,
        shiftCount: data.count,
        totalEarnings: data.totalEarnings,
        avgHourlyRate: data.count ? data.totalRate / data.count : 0,
      }));

      locationData.sort((a, b) => b.shiftCount - a.shiftCount);
      setLocations(locationData);
    } catch (error) {
      console.error('Error fetching locations:', error);
      toast.error(getApiErrorMessage(error) || 'Failed to load location data');
    } finally {
      setLoading(false);
    }
  };

  const filteredLocations = locations.filter(location =>
    location.address.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const stats = {
    totalLocations: locations.length,
    totalShifts: locations.reduce((sum, l) => sum + l.shiftCount, 0),
    totalEarnings: locations.reduce((sum, l) => sum + l.totalEarnings, 0),
    avgRate: locations.length > 0 
      ? locations.reduce((sum, l) => sum + l.avgHourlyRate, 0) / locations.length 
      : 0,
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Location Analytics</h1>
          <p className="text-muted-foreground">Analyze shift distribution across locations</p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Locations</CardTitle>
              <MapPin className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalLocations}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Shifts</CardTitle>
              <Briefcase className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalShifts}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Est. Total Earnings</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">${stats.totalEarnings.toFixed(0)}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Avg Hourly Rate</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">${stats.avgRate.toFixed(2)}</div>
            </CardContent>
          </Card>
        </div>

        {/* Locations Table */}
        <Card>
          <CardHeader>
            <CardTitle>All Locations</CardTitle>
            <CardDescription>Shift activity by location</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="mb-6">
              <div className="relative max-w-md">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search locations..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>

            {loading ? (
              <div className="flex justify-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
              </div>
            ) : filteredLocations.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                No locations found
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Location</TableHead>
                      <TableHead>Shifts</TableHead>
                      <TableHead>Est. Earnings</TableHead>
                      <TableHead>Avg Rate</TableHead>
                      <TableHead>Activity</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredLocations.map((location, index) => (
                      <TableRow key={index}>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Building className="h-4 w-4 text-muted-foreground" />
                            <span className="font-medium">{location.address}</span>
                          </div>
                        </TableCell>
                        <TableCell>{location.shiftCount}</TableCell>
                        <TableCell>${location.totalEarnings.toFixed(0)}</TableCell>
                        <TableCell>${location.avgHourlyRate.toFixed(2)}/hr</TableCell>
                        <TableCell>
                          <Badge 
                            className={
                              location.shiftCount >= 10 
                                ? 'bg-green-500/10 text-green-500 border-green-500/20'
                                : location.shiftCount >= 5
                                ? 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20'
                                : 'bg-muted text-muted-foreground'
                            }
                          >
                            {location.shiftCount >= 10 ? 'High' : location.shiftCount >= 5 ? 'Medium' : 'Low'}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default AdminLocations;
