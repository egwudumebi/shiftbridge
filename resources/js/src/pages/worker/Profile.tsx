import { useState, useEffect } from 'react';
import {
  User,
  Star,
  Award,
  Clock,
  MapPin,
  Edit3,
  Save,
  X,
  Plus,
  Trash2,
  Loader2,
  Briefcase,
  Calendar,
  DollarSign,
  CheckCircle,
  Shield
} from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Slider } from '@/components/ui/slider';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { apiClient, getApiErrorMessage, unwrapData } from '@/api/client';
import { AddressAutocomplete } from '@/components/AddressAutocomplete';

interface Rating {
  id: string;
  rating: number;
  review: string | null;
  created_at: string;
}

interface ProfileData {
  skills: string[];
  certifications: string[];
  bio: string;
  availability: Record<string, boolean>;
  hourly_rate_min: number;
  hourly_rate_max: number;
  preferred_radius_miles: number;
  location_lat: number | null;
  location_lng: number | null;
  location_address: string;
  work_authorization: string;
}

const WORK_AUTHORIZATION_OPTIONS = [
  { value: 'citizen', label: 'Citizen' },
  { value: 'permanent_resident', label: 'Permanent Resident' },
  { value: 'work_visa', label: 'Work Visa' },
  { value: 'student_visa', label: 'Student Visa (with work permit)' },
  { value: 'temporary_work_permit', label: 'Temporary Work Permit' },
  { value: 'other', label: 'Other' },
];

const DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

const WorkerProfile = () => {
  const { user, profile } = useAuth();
  const { toast } = useToast();
  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [ratings, setRatings] = useState<Rating[]>([]);
  const [averageRating, setAverageRating] = useState(0);
  const [completedShifts, setCompletedShifts] = useState(0);

  const [profileData, setProfileData] = useState<ProfileData>({
    skills: [],
    certifications: [],
    bio: '',
    availability: {
      monday: true,
      tuesday: true,
      wednesday: true,
      thursday: true,
      friday: true,
      saturday: false,
      sunday: false
    },
    hourly_rate_min: 15,
    hourly_rate_max: 50,
    preferred_radius_miles: 25,
    location_lat: null,
    location_lng: null,
    location_address: '',
    work_authorization: ''
  });
  const [isGettingLocation, setIsGettingLocation] = useState(false);

  const [newSkill, setNewSkill] = useState('');
  const [newCertification, setNewCertification] = useState('');

  useEffect(() => {
    if (user) {
      fetchProfileData();
      fetchRatings();
      fetchCompletedShifts();
    }
  }, [user]);

  const fetchProfileData = async () => {
    try {
      const data = unwrapData<any>(await apiClient.get('/profile'));
      if (data) {
        setProfileData({
          skills: data.skills || [],
          certifications: data.certifications || [],
          bio: data.bio || '',
          availability: (data.availability as Record<string, boolean>) || profileData.availability,
          hourly_rate_min: data.hourly_rate_min || 15,
          hourly_rate_max: data.hourly_rate_max || 50,
          preferred_radius_miles: data.preferred_radius_miles || 25,
          location_lat: data.location_lat,
          location_lng: data.location_lng,
          location_address: data.location_address || '',
          work_authorization: data.work_authorization || ''
        });
      }
    } catch (error) {
      console.error('Error fetching profile:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchRatings = async () => {
    try {
      const payload = unwrapData<{ ratings: Rating[]; average: number }>(await apiClient.get('/ratings'));
      setRatings(payload?.ratings || []);
      setAverageRating(payload?.average || 0);
    } catch (error) {
      console.error('Error fetching ratings:', error);
    }
  };

  const fetchCompletedShifts = async () => {
    try {
      const apps = unwrapData<any[]>(await apiClient.get('/shift-applications')) || [];
      setCompletedShifts(apps.filter((a) => a.status === 'completed').length);
    } catch (error) {
      console.error('Error fetching completed shifts:', error);
    }
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await apiClient.put('/profile', {
        skills: profileData.skills,
        certifications: profileData.certifications,
        bio: profileData.bio,
        availability: profileData.availability,
        hourly_rate_min: profileData.hourly_rate_min,
        hourly_rate_max: profileData.hourly_rate_max,
        preferred_radius_miles: profileData.preferred_radius_miles,
        location_lat: profileData.location_lat,
        location_lng: profileData.location_lng,
        location_address: profileData.location_address,
        work_authorization: profileData.work_authorization || null
      });

      toast({
        title: 'Profile Updated',
        description: 'Your profile has been saved successfully.',
      });
      setIsEditing(false);
    } catch (error) {
      console.error('Error saving profile:', error);
      toast({
        title: 'Error',
        description: getApiErrorMessage(error) || 'Failed to save profile. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const getCurrentLocation = () => {
    if (!navigator.geolocation) {
      toast({
        title: 'Error',
        description: 'Geolocation is not supported by your browser.',
        variant: 'destructive',
      });
      return;
    }

    setIsGettingLocation(true);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        setProfileData({
          ...profileData,
          location_lat: latitude,
          location_lng: longitude,
          location_address: `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`
        });
        setIsGettingLocation(false);
        toast({
          title: 'Location Updated',
          description: 'Your current location has been set.',
        });
      },
      (error) => {
        setIsGettingLocation(false);
        toast({
          title: 'Location Error',
          description: 'Unable to get your location. Please try again or enter manually.',
          variant: 'destructive',
        });
        console.error('Geolocation error:', error);
      }
    );
  };

  const addSkill = () => {
    if (newSkill.trim() && !profileData.skills.includes(newSkill.trim())) {
      setProfileData({
        ...profileData,
        skills: [...profileData.skills, newSkill.trim()]
      });
      setNewSkill('');
    }
  };

  const removeSkill = (skill: string) => {
    setProfileData({
      ...profileData,
      skills: profileData.skills.filter(s => s !== skill)
    });
  };

  const addCertification = () => {
    if (newCertification.trim() && !profileData.certifications.includes(newCertification.trim())) {
      setProfileData({
        ...profileData,
        certifications: [...profileData.certifications, newCertification.trim()]
      });
      setNewCertification('');
    }
  };

  const removeCertification = (cert: string) => {
    setProfileData({
      ...profileData,
      certifications: profileData.certifications.filter(c => c !== cert)
    });
  };

  const toggleAvailability = (day: string) => {
    setProfileData({
      ...profileData,
      availability: {
        ...profileData.availability,
        [day]: !profileData.availability[day]
      }
    });
  };

  const renderStars = (rating: number) => {
    return Array.from({ length: 5 }, (_, i) => (
      <Star
        key={i}
        className={`w-4 h-4 ${i < rating ? 'fill-amber-400 text-amber-400' : 'text-muted-foreground/30'}`}
      />
    ));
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

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl lg:text-3xl font-bold text-foreground">
              My Profile
            </h1>
            <p className="text-muted-foreground mt-1">
              Manage your skills, availability, and preferences
            </p>
          </div>
          {isEditing ? (
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setIsEditing(false)}>
                <X className="w-4 h-4 mr-2" />
                Cancel
              </Button>
              <Button variant="cta" onClick={handleSave} disabled={isSaving}>
                {isSaving ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <Save className="w-4 h-4 mr-2" />
                )}
                Save Changes
              </Button>
            </div>
          ) : (
            <Button variant="outline" onClick={() => setIsEditing(true)}>
              <Edit3 className="w-4 h-4 mr-2" />
              Edit Profile
            </Button>
          )}
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Profile Overview */}
          <Card className="border-border">
            <CardContent className="pt-6">
              <div className="text-center mb-6">
                <Avatar className="w-24 h-24 mx-auto mb-4">
                  <AvatarImage src={profile?.avatar_url || ''} />
                  <AvatarFallback className="text-2xl bg-accent/10 text-accent">
                    {profile?.first_name?.[0]}{profile?.last_name?.[0]}
                  </AvatarFallback>
                </Avatar>
                <h2 className="font-display text-xl font-bold text-foreground">
                  {profile?.first_name} {profile?.last_name}
                </h2>
                <p className="text-muted-foreground text-sm">{profile?.email}</p>
                {profile?.is_verified && (
                  <Badge className="mt-2 bg-success/10 text-success border-0">
                    <CheckCircle className="w-3 h-3 mr-1" />
                    Verified Worker
                  </Badge>
                )}
              </div>

              <Separator className="mb-6" />

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Star className="w-4 h-4" />
                    <span>Rating</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="font-display font-bold text-foreground">{averageRating || 'N/A'}</span>
                    {averageRating > 0 && <Star className="w-4 h-4 fill-amber-400 text-amber-400" />}
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Briefcase className="w-4 h-4" />
                    <span>Shifts Completed</span>
                  </div>
                  <span className="font-display font-bold text-foreground">{completedShifts}</span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Award className="w-4 h-4" />
                    <span>Reviews</span>
                  </div>
                  <span className="font-display font-bold text-foreground">{ratings.length}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Bio */}
            <Card className="border-border">
              <CardHeader>
                <CardTitle className="font-display flex items-center gap-2">
                  <User className="w-5 h-5 text-accent" />
                  About Me
                </CardTitle>
              </CardHeader>
              <CardContent>
                {isEditing ? (
                  <Textarea
                    value={profileData.bio}
                    onChange={(e) => setProfileData({ ...profileData, bio: e.target.value })}
                    placeholder="Tell employers about yourself, your experience, and what makes you a great worker..."
                    className="min-h-[120px]"
                  />
                ) : (
                  <p className="text-muted-foreground">
                    {profileData.bio || 'No bio added yet. Click Edit Profile to add one.'}
                  </p>
                )}
              </CardContent>
            </Card>

            {/* Skills */}
            <Card className="border-border">
              <CardHeader>
                <CardTitle className="font-display flex items-center gap-2">
                  <Briefcase className="w-5 h-5 text-accent" />
                  Skills
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2 mb-4">
                  {profileData.skills.length === 0 ? (
                    <p className="text-muted-foreground text-sm">No skills added yet</p>
                  ) : (
                    profileData.skills.map((skill) => (
                      <Badge key={skill} variant="secondary" className="px-3 py-1">
                        {skill}
                        {isEditing && (
                          <button onClick={() => removeSkill(skill)} className="ml-2 hover:text-destructive">
                            <X className="w-3 h-3" />
                          </button>
                        )}
                      </Badge>
                    ))
                  )}
                </div>
                {isEditing && (
                  <div className="flex gap-2">
                    <Input
                      value={newSkill}
                      onChange={(e) => setNewSkill(e.target.value)}
                      placeholder="Add a skill..."
                      onKeyPress={(e) => e.key === 'Enter' && addSkill()}
                    />
                    <Button variant="outline" size="icon" onClick={addSkill}>
                      <Plus className="w-4 h-4" />
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Certifications */}
            <Card className="border-border">
              <CardHeader>
                <CardTitle className="font-display flex items-center gap-2">
                  <Award className="w-5 h-5 text-accent" />
                  Certifications
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2 mb-4">
                  {profileData.certifications.length === 0 ? (
                    <p className="text-muted-foreground text-sm">No certifications added yet</p>
                  ) : (
                    profileData.certifications.map((cert) => (
                      <Badge key={cert} className="px-3 py-1 bg-accent/10 text-accent border-0">
                        {cert}
                        {isEditing && (
                          <button onClick={() => removeCertification(cert)} className="ml-2 hover:text-destructive">
                            <X className="w-3 h-3" />
                          </button>
                        )}
                      </Badge>
                    ))
                  )}
                </div>
                {isEditing && (
                  <div className="flex gap-2">
                    <Input
                      value={newCertification}
                      onChange={(e) => setNewCertification(e.target.value)}
                      placeholder="Add a certification..."
                      onKeyPress={(e) => e.key === 'Enter' && addCertification()}
                    />
                    <Button variant="outline" size="icon" onClick={addCertification}>
                      <Plus className="w-4 h-4" />
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Work Authorization */}
            <Card className="border-border">
              <CardHeader>
                <CardTitle className="font-display flex items-center gap-2">
                  <Shield className="w-5 h-5 text-accent" />
                  Work Authorization
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-muted-foreground mb-3">
                  Your work authorization status will be visible to employers when you apply for shifts.
                </p>
                {isEditing ? (
                  <Select
                    value={profileData.work_authorization}
                    onValueChange={(value) => setProfileData({ ...profileData, work_authorization: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select your work authorization status" />
                    </SelectTrigger>
                    <SelectContent>
                      {WORK_AUTHORIZATION_OPTIONS.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ) : (
                  <div className="flex items-center gap-2">
                    {profileData.work_authorization ? (
                      <Badge className="bg-accent/10 text-accent border-0">
                        <Shield className="w-3 h-3 mr-1" />
                        {WORK_AUTHORIZATION_OPTIONS.find(o => o.value === profileData.work_authorization)?.label || profileData.work_authorization}
                      </Badge>
                    ) : (
                      <p className="text-muted-foreground text-sm">Not specified</p>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Availability */}
            <Card className="border-border">
              <CardHeader>
                <CardTitle className="font-display flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-accent" />
                  Availability
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
                  {DAYS.map((day) => (
                    <div
                      key={day}
                      className={`p-3 rounded-lg text-center transition-colors ${
                        profileData.availability[day]
                          ? 'bg-success/10 border border-success/20'
                          : 'bg-secondary border border-border'
                      }`}
                    >
                      <p className="text-sm font-medium capitalize mb-2">{day.slice(0, 3)}</p>
                      {isEditing ? (
                        <Switch
                          checked={profileData.availability[day]}
                          onCheckedChange={() => toggleAvailability(day)}
                        />
                      ) : (
                        <p className={`text-xs ${profileData.availability[day] ? 'text-success' : 'text-muted-foreground'}`}>
                          {profileData.availability[day] ? 'Available' : 'Off'}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Preferences */}
            <Card className="border-border">
              <CardHeader>
                <CardTitle className="font-display flex items-center gap-2">
                  <DollarSign className="w-5 h-5 text-accent" />
                  Work Preferences
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div>
                  <div className="flex justify-between mb-2">
                    <label className="text-sm text-muted-foreground">Hourly Rate Range</label>
                    <span className="text-sm font-medium text-foreground">
                      ${profileData.hourly_rate_min} - ${profileData.hourly_rate_max}/hr
                    </span>
                  </div>
                  {isEditing && (
                    <Slider
                      value={[profileData.hourly_rate_min, profileData.hourly_rate_max]}
                      min={10}
                      max={100}
                      step={5}
                      onValueChange={([min, max]) => setProfileData({
                        ...profileData,
                        hourly_rate_min: min,
                        hourly_rate_max: max
                      })}
                      className="mt-2"
                    />
                  )}
                </div>

                <div>
                  <div className="flex justify-between mb-2">
                    <label className="text-sm text-muted-foreground flex items-center gap-1">
                      <MapPin className="w-3 h-3" />
                      Preferred Travel Radius
                    </label>
                    <span className="text-sm font-medium text-foreground">
                      {profileData.preferred_radius_miles} miles
                    </span>
                  </div>
                  {isEditing && (
                    <Slider
                      value={[profileData.preferred_radius_miles]}
                      min={5}
                      max={100}
                      step={5}
                      onValueChange={([value]) => setProfileData({
                        ...profileData,
                        preferred_radius_miles: value
                      })}
                      className="mt-2"
                    />
                  )}
                </div>

                <Separator />

                {/* Location for Geo-Proximity */}
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <label className="text-sm text-muted-foreground flex items-center gap-1">
                      <MapPin className="w-3 h-3" />
                      Home Location
                    </label>
                    {profileData.location_lat && profileData.location_lng ? (
                      <Badge variant="secondary" className="bg-success/10 text-success border-0">
                        <CheckCircle className="w-3 h-3 mr-1" />
                        Set
                      </Badge>
                    ) : (
                      <Badge variant="secondary" className="bg-warning/10 text-warning border-0">
                        Not Set
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground mb-3">
                    Your location helps us match you with nearby shifts and improves your visibility to employers.
                  </p>
                  {profileData.location_address && (
                    <p className="text-sm font-medium text-foreground mb-3">
                      📍 {profileData.location_address}
                    </p>
                  )}
                  {isEditing && (
                    <div className="space-y-3">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={getCurrentLocation}
                        disabled={isGettingLocation}
                        className="w-full"
                      >
                        {isGettingLocation ? (
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        ) : (
                          <MapPin className="w-4 h-4 mr-2" />
                        )}
                        Use Current Location
                      </Button>
                      <div className="text-center text-xs text-muted-foreground">or search for your address</div>
                      <AddressAutocomplete
                        value={profileData.location_address}
                        onChange={(address, lat, lng) => setProfileData({ 
                          ...profileData, 
                          location_address: address,
                          location_lat: lat ?? profileData.location_lat,
                          location_lng: lng ?? profileData.location_lng
                        })}
                        placeholder="Start typing your address..."
                      />
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Ratings & Reviews */}
            <Card className="border-border">
              <CardHeader>
                <CardTitle className="font-display flex items-center gap-2">
                  <Star className="w-5 h-5 text-accent" />
                  Reviews ({ratings.length})
                </CardTitle>
              </CardHeader>
              <CardContent>
                {ratings.length === 0 ? (
                  <p className="text-muted-foreground text-center py-8">
                    No reviews yet. Complete shifts to receive reviews from employers.
                  </p>
                ) : (
                  <div className="space-y-4">
                    {ratings.slice(0, 5).map((rating) => (
                      <div key={rating.id} className="p-4 rounded-lg bg-secondary/50">
                        <div className="flex items-center gap-2 mb-2">
                          <div className="flex">{renderStars(rating.rating)}</div>
                          <span className="text-xs text-muted-foreground">
                            {new Date(rating.created_at).toLocaleDateString()}
                          </span>
                        </div>
                        {rating.review && (
                          <p className="text-sm text-muted-foreground">{rating.review}</p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default WorkerProfile;
