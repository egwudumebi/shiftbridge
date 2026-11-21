import { useState, useEffect } from 'react';
import { 
  Search, 
  MapPin, 
  Clock, 
  Filter, 
  Briefcase,
  Zap,
  Loader2,
  Calendar,
  Map,
  List,
  Navigation,
  CheckCircle
} from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Slider } from '@/components/ui/slider';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { apiClient, getApiErrorMessage, unwrapData } from '@/api/client';
import { dateOnly, getTodayString } from '@/lib/utils';
import ShiftMap from '@/components/shifts/ShiftMap';
import { ShiftDetailsSheet } from '@/components/shifts/ShiftDetailsSheet';

interface Shift {
  id: string;
  title: string;
  description: string | null;
  location_address: string;
  location_lat: number | null;
  location_lng: number | null;
  shift_date: string;
  start_time: string;
  end_time: string;
  hourly_rate: number;
  spots_available: number;
  spots_filled: number;
  required_skills: string[];
  is_urgent: boolean;
  employer_id: string;
}

const FindShifts = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('date');
  const [applyingTo, setApplyingTo] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'list' | 'map'>('list');
  const [mapboxToken, setMapboxToken] = useState<string | null>(null);
  const [isLoadingToken, setIsLoadingToken] = useState(true);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [radiusFilter, setRadiusFilter] = useState(25);
  const [showFilters, setShowFilters] = useState(false);
  const [selectedShiftId, setSelectedShiftId] = useState<string | null>(null);
  const [detailsSheetOpen, setDetailsSheetOpen] = useState(false);
  const [selectedShift, setSelectedShift] = useState<Shift | null>(null);
  const [appliedShiftIds, setAppliedShiftIds] = useState<Set<string>>(new Set());
  const [userSkills, setUserSkills] = useState<string[]>([]);
  const [selectedSkillsFilter, setSelectedSkillsFilter] = useState<string[]>([]);
  const [matchMySkills, setMatchMySkills] = useState(false);

  // Fetch platform Mapbox token
  useEffect(() => {
    const fetchMapboxToken = async () => {
      try {
        const payload = unwrapData<{ token?: string }>(await apiClient.get('/mapbox-token'));
        if (payload?.token) {
          setMapboxToken(payload.token);
        }
      } catch (err) {
        console.log('Mapbox token not available:', err);
      } finally {
        setIsLoadingToken(false);
      }
    };
    fetchMapboxToken();
  }, []);

  useEffect(() => {
    // Get user location
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setUserLocation({
            lat: position.coords.latitude,
            lng: position.coords.longitude
          });
        },
        (error) => {
          console.log('Location access denied:', error);
        }
      );
    }
  }, []);

  const fetchShifts = async () => {
    try {
      const data = unwrapData<Shift[]>(await apiClient.get('/shifts', {
        params: { status: 'open', from_date: getTodayString() },
      })) || [];

      setShifts(data.map((shift) => ({
        ...shift,
        shift_date: dateOnly(shift.shift_date),
        required_skills: shift.required_skills || [],
      })));
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchAppliedShifts = async () => {
    if (!user) return;
    
    try {
      const data = unwrapData<Array<{ shift_id: string }>>(await apiClient.get('/shift-applications')) || [];
      setAppliedShiftIds(new Set(data.map(app => app.shift_id)));
    } catch (error) {
      console.error('Error:', error);
    }
  };

  const fetchUserProfile = async () => {
    if (!user) return;
    
    try {
      const data = unwrapData<{ skills?: string[] }>(await apiClient.get('/profile'));
      if (data?.skills) {
        setUserSkills(data.skills);
      }
    } catch (error) {
      console.error('Error fetching profile:', error);
    }
  };

  useEffect(() => {
    fetchShifts();
    fetchAppliedShifts();
    fetchUserProfile();
  }, [user]);

  const handleApply = async (shiftId: string) => {
    if (!user) {
      toast({
        title: 'Not authenticated',
        description: 'Please log in to apply for shifts.',
        variant: 'destructive',
      });
      return;
    }

    setApplyingTo(shiftId);

    try {
      await apiClient.post('/shift-applications', { shift_id: shiftId });

      toast({
        title: 'Application Submitted!',
        description: 'The employer will review your application.',
      });

      // Update applied shifts locally
      setAppliedShiftIds(prev => new Set([...prev, shiftId]));
    } catch (error: any) {
      const code = error?.response?.data?.error?.code;
      if (code === 'ALREADY_APPLIED') {
        toast({
          title: 'Already Applied',
          description: 'You have already applied for this shift.',
          variant: 'destructive',
        });
      } else {
        console.error('Error applying:', error);
        toast({
          title: 'Error',
          description: getApiErrorMessage(error) || 'Failed to apply. Please try again.',
          variant: 'destructive',
        });
      }
    } finally {
      setApplyingTo(null);
    }
  };

  const calculateDistance = (lat1: number, lng1: number, lat2: number, lng2: number) => {
    const R = 3959; // Earth's radius in miles
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLng = (lng2 - lng1) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLng/2) * Math.sin(dLng/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  };

  const filteredShifts = shifts.filter(shift => {
    const matchesSearch = 
      shift.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      shift.location_address.toLowerCase().includes(searchQuery.toLowerCase());
    
    // Filter by radius if user location is available
    let matchesDistance = true;
    if (userLocation && shift.location_lat && shift.location_lng) {
      const distance = calculateDistance(
        userLocation.lat, userLocation.lng,
        shift.location_lat, shift.location_lng
      );
      matchesDistance = distance <= radiusFilter;
    }
    
    // Filter by skills matching
    let matchesSkills = true;
    if (matchMySkills && userSkills.length > 0 && shift.required_skills?.length > 0) {
      // Check if worker has at least one matching skill
      matchesSkills = shift.required_skills.some(reqSkill =>
        userSkills.some(mySkill => 
          mySkill.toLowerCase().trim() === reqSkill.toLowerCase().trim()
        )
      );
    }
    
    // Filter by selected skill filters
    if (selectedSkillsFilter.length > 0 && shift.required_skills?.length > 0) {
      matchesSkills = matchesSkills && selectedSkillsFilter.some(filterSkill =>
        shift.required_skills.some(reqSkill => 
          reqSkill.toLowerCase().trim() === filterSkill.toLowerCase().trim()
        )
      );
    }
    
    return matchesSearch && matchesDistance && matchesSkills;
  });

  // Get all unique skills from available shifts
  const allShiftSkills = [...new Set(
    shifts.flatMap(s => s.required_skills || [])
  )].sort();


  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    if (date.toDateString() === today.toDateString()) return 'Today';
    if (date.toDateString() === tomorrow.toDateString()) return 'Tomorrow';
    
    return date.toLocaleDateString('en-US', { 
      weekday: 'short', 
      month: 'short', 
      day: 'numeric' 
    });
  };

  const formatTime = (timeStr: string) => {
    const [hours, minutes] = timeStr.split(':');
    const hour = parseInt(hours);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const hour12 = hour % 12 || 12;
    return `${hour12}:${minutes} ${ampm}`;
  };

  const calculateDuration = (start: string, end: string) => {
    const startDate = new Date(`2000-01-01T${start}`);
    const endDate = new Date(`2000-01-01T${end}`);
    let hours = (endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60);
    if (hours < 0) hours += 24;
    return `${hours} hours`;
  };

  const calculateTotalPay = (hourlyRate: number, start: string, end: string) => {
    const startDate = new Date(`2000-01-01T${start}`);
    const endDate = new Date(`2000-01-01T${end}`);
    let hours = (endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60);
    if (hours < 0) hours += 24;
    return (hourlyRate * hours).toFixed(0);
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl lg:text-3xl font-bold text-foreground">
              Find Shifts
            </h1>
            <p className="text-muted-foreground mt-1">
              {filteredShifts.length} shifts available {userLocation ? `within ${radiusFilter} miles` : 'near you'}
            </p>
          </div>
          <div className="flex gap-2">
            <Tabs value={viewMode} onValueChange={(v) => setViewMode(v as 'list' | 'map')}>
              <TabsList>
                <TabsTrigger value="list" className="flex items-center gap-1">
                  <List className="w-4 h-4" />
                  List
                </TabsTrigger>
                <TabsTrigger value="map" className="flex items-center gap-1">
                  <Map className="w-4 h-4" />
                  Map
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
        </div>

        {/* Search & Filters */}
        <div className="space-y-4">
          <div className="flex flex-col lg:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
              <Input
                placeholder="Search by job title or location..."
                className="pl-10"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <div className="flex gap-3">
              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger className="w-[140px]">
                  <SelectValue placeholder="Sort by" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="date">Date</SelectItem>
                  <SelectItem value="pay">Highest Pay</SelectItem>
                  <SelectItem value="distance">Nearest</SelectItem>
                </SelectContent>
              </Select>
              <Button 
                variant={showFilters ? "default" : "outline"} 
                size="icon"
                onClick={() => setShowFilters(!showFilters)}
              >
                <Filter className="w-4 h-4" />
              </Button>
            </div>
          </div>

          {/* Expanded Filters */}
          {showFilters && (
            <Card className="border-border">
              <CardContent className="pt-4">
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {/* Distance Filter */}
                  {userLocation && (
                    <div>
                      <div className="flex justify-between mb-2">
                        <label className="text-sm text-muted-foreground flex items-center gap-1">
                          <Navigation className="w-3 h-3" />
                          Search Radius
                        </label>
                        <span className="text-sm font-medium text-foreground">{radiusFilter} miles</span>
                      </div>
                      <Slider
                        value={[radiusFilter]}
                        min={5}
                        max={100}
                        step={5}
                        onValueChange={([value]) => setRadiusFilter(value)}
                      />
                    </div>
                  )}
                  {!userLocation && (
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <MapPin className="w-4 h-4" />
                      <span>Enable location access for distance filtering</span>
                    </div>
                  )}

                  {/* Skills Filter */}
                  <div className="md:col-span-2">
                    <div className="flex justify-between items-center mb-2">
                      <label className="text-sm text-muted-foreground flex items-center gap-1">
                        <Briefcase className="w-3 h-3" />
                        Skills Filter
                      </label>
                      {userSkills.length > 0 && (
                        <Button
                          variant={matchMySkills ? "default" : "outline"}
                          size="sm"
                          onClick={() => setMatchMySkills(!matchMySkills)}
                          className="h-7 text-xs"
                        >
                          <CheckCircle className="w-3 h-3 mr-1" />
                          Match my skills
                        </Button>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {allShiftSkills.slice(0, 10).map((skill) => (
                        <Badge
                          key={skill}
                          variant={selectedSkillsFilter.includes(skill) ? "default" : "outline"}
                          className="cursor-pointer hover:bg-accent/80 transition-colors"
                          onClick={() => {
                            setSelectedSkillsFilter(prev =>
                              prev.includes(skill)
                                ? prev.filter(s => s !== skill)
                                : [...prev, skill]
                            );
                          }}
                        >
                          {skill}
                        </Badge>
                      ))}
                      {selectedSkillsFilter.length > 0 && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setSelectedSkillsFilter([])}
                          className="h-6 text-xs text-muted-foreground"
                        >
                          Clear all
                        </Button>
                      )}
                    </div>
                    {userSkills.length > 0 && matchMySkills && (
                      <p className="text-xs text-muted-foreground mt-2">
                        Your skills: {userSkills.join(', ')}
                      </p>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Content */}
        {viewMode === 'map' ? (
          <div className="h-[600px]">
            {isLoadingToken ? (
              <div className="flex items-center justify-center h-full">
                <Loader2 className="w-8 h-8 animate-spin text-accent" />
              </div>
            ) : mapboxToken ? (
              <ShiftMap
                shifts={filteredShifts}
                mapboxToken={mapboxToken}
                userLocation={userLocation}
                onShiftSelect={setSelectedShiftId}
              />
            ) : (
              <Card className="h-full flex items-center justify-center">
                <CardContent className="text-center py-12">
                  <Map className="w-16 h-16 mx-auto mb-4 text-muted-foreground" />
                  <h3 className="font-display text-lg font-semibold mb-2">Map View Unavailable</h3>
                  <p className="text-muted-foreground">
                    Map view is currently not configured. Please use the list view.
                  </p>
                </CardContent>
              </Card>
            )}
          </div>
        ) : (
          <>
            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-8 h-8 animate-spin text-accent" />
              </div>
            ) : filteredShifts.length === 0 ? (
              <Card className="border-border">
                <CardContent className="py-12 text-center">
                  <div className="w-16 h-16 rounded-full bg-secondary mx-auto mb-4 flex items-center justify-center">
                    <Briefcase className="w-8 h-8 text-muted-foreground" />
                  </div>
                  <h3 className="font-display text-lg font-semibold text-foreground mb-2">
                    No shifts available
                  </h3>
                  <p className="text-muted-foreground">
                    {userLocation ? 'Try expanding your search radius' : 'Check back later for new opportunities'}
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-4">
                {filteredShifts.map((shift) => (
                  <Card 
                    key={shift.id} 
                    className={`border-border hover:border-accent/50 transition-all duration-200 hover:shadow-elevated overflow-hidden group ${
                      selectedShiftId === shift.id ? 'ring-2 ring-accent' : ''
                    }`}
                  >
                    <CardContent className="p-0">
                      <div className="flex flex-col lg:flex-row">
                        {/* Main Content */}
                        <div className="flex-1 p-6">
                          <div className="flex items-start justify-between mb-3">
                            <div>
                              <div className="flex items-center gap-2 mb-1">
                                <h3 className="font-display text-lg font-semibold text-foreground">
                                  {shift.title}
                                </h3>
                                {appliedShiftIds.has(shift.id) && (
                                  <Badge className="bg-success/10 text-success border-0">
                                    <CheckCircle className="w-3 h-3 mr-1" />
                                    Applied
                                  </Badge>
                                )}
                                {shift.is_urgent && (
                                  <Badge className="bg-cta/10 text-cta border-0">
                                    <Zap className="w-3 h-3 mr-1" />
                                    Urgent
                                  </Badge>
                                )}
                              </div>
                            </div>
                            <div className="text-right">
                              <p className="text-2xl font-display font-bold text-accent">
                                ${shift.hourly_rate}<span className="text-sm font-normal text-muted-foreground">/hr</span>
                              </p>
                              <p className="text-sm text-muted-foreground">
                                ${calculateTotalPay(shift.hourly_rate, shift.start_time, shift.end_time)} total
                              </p>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground mb-4">
                            <span className="flex items-center gap-1">
                              <MapPin className="w-4 h-4" />
                              {shift.location_address}
                            </span>
                            <span className="flex items-center gap-1">
                              <Clock className="w-4 h-4" />
                              {formatTime(shift.start_time)} - {formatTime(shift.end_time)} ({calculateDuration(shift.start_time, shift.end_time)})
                            </span>
                          </div>

                          {shift.required_skills && shift.required_skills.length > 0 && (
                            <div className="flex flex-wrap gap-2">
                              {shift.required_skills.map((skill) => (
                                <Badge key={skill} variant="secondary" className="text-xs">
                                  {skill}
                                </Badge>
                              ))}
                            </div>
                          )}
                        </div>

                        {/* Right Panel */}
                        <div className="lg:w-48 p-6 bg-secondary/30 flex flex-col justify-center items-center gap-3 border-t lg:border-t-0 lg:border-l border-border">
                          <p className="text-sm text-muted-foreground text-center">
                            <Calendar className="w-4 h-4 inline mr-1" />
                            <span className="font-semibold text-foreground">{formatDate(shift.shift_date)}</span>
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {shift.spots_available - shift.spots_filled} spots left
                          </p>
                          {appliedShiftIds.has(shift.id) ? (
                            <div className="w-full flex items-center justify-center gap-2 py-2 px-4 rounded-md bg-success/10 text-success font-medium">
                              <CheckCircle className="w-4 h-4" />
                              Applied
                            </div>
                          ) : (
                            <Button 
                              variant="cta" 
                              className="w-full"
                              onClick={() => handleApply(shift.id)}
                              disabled={applyingTo === shift.id}
                            >
                              {applyingTo === shift.id ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                              ) : (
                                'Apply Now'
                              )}
                            </Button>
                          )}
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            className="w-full"
                            onClick={() => {
                              setSelectedShift(shift);
                              setDetailsSheetOpen(true);
                            }}
                          >
                            View Details
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </>
        )}

        {/* Shift Details Sheet */}
        <ShiftDetailsSheet
          shift={selectedShift}
          open={detailsSheetOpen}
          onOpenChange={setDetailsSheetOpen}
          onApply={handleApply}
          isApplying={applyingTo === selectedShift?.id}
          hasApplied={selectedShift ? appliedShiftIds.has(selectedShift.id) : false}
        />
      </div>
    </DashboardLayout>
  );
};

export default FindShifts;
