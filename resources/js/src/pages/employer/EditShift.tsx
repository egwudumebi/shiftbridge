import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { 
  ArrowLeft, 
  MapPin, 
  Clock, 
  DollarSign, 
  Users,
  Zap,
  Plus,
  X,
  Calendar,
  Loader2,
  AlertTriangle
} from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { apiClient, getApiErrorMessage, unwrapData } from '@/api/client';
import { AddressAutocomplete } from '@/components/AddressAutocomplete';
import { dateOnly } from '@/lib/utils';
import { z } from 'zod';

const shiftSchema = z.object({
  title: z.string().min(3, 'Title must be at least 3 characters').max(100),
  description: z.string().max(1000).optional(),
  location_address: z.string().min(5, 'Please enter a valid address'),
  shift_date: z.string().min(1, 'Date is required'),
  start_time: z.string().min(1, 'Start time is required'),
  end_time: z.string().min(1, 'End time is required'),
  hourly_rate: z.number().min(1, 'Hourly rate must be at least $1').max(500),
  spots_available: z.number().min(1, 'At least 1 spot required').max(100),
});

const commonSkills = [
  'Lifting (50+ lbs)',
  'Forklift Certified',
  'Food Handler',
  'Customer Service',
  'Cash Handling',
  'First Aid',
  'Security License',
  'Driver License',
];

const EditShift = () => {
  const { shiftId } = useParams<{ shiftId: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user } = useAuth();
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [newSkill, setNewSkill] = useState('');
  const [canEdit, setCanEdit] = useState(true);
  const [editRestrictionReason, setEditRestrictionReason] = useState('');
  
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    location_address: '',
    location_lat: null as number | null,
    location_lng: null as number | null,
    shift_date: '',
    start_time: '',
    end_time: '',
    hourly_rate: '',
    spots_available: '1',
    is_urgent: false,
    notes: '',
    status: '',
    spots_filled: 0,
  });

  const [selectedSkills, setSelectedSkills] = useState<string[]>([]);

  useEffect(() => {
    const fetchShift = async () => {
      if (!shiftId || !user) return;

      try {
        const shift = unwrapData<any>(await apiClient.get(`/shifts/${shiftId}`));

        if (!shift || (user && shift.employer_id !== user.id)) {
          toast({
            title: 'Shift not found',
            description: 'The shift you are trying to edit does not exist.',
            variant: 'destructive',
          });
          navigate('/employer/shifts');
          return;
        }

        // Check if shift can be edited
        const nonEditableStatuses = ['completed', 'cancelled'];
        if (nonEditableStatuses.includes(shift.status)) {
          setCanEdit(false);
          setEditRestrictionReason(`This shift has been ${shift.status} and cannot be edited.`);
        } else if (shift.spots_filled > 0) {
          // Allow limited editing when workers are engaged
          setCanEdit(true);
          setEditRestrictionReason('Workers have been assigned. Some fields are restricted to protect their agreement.');
        }

        setFormData({
          title: shift.title,
          description: shift.description || '',
          location_address: shift.location_address,
          location_lat: shift.location_lat,
          location_lng: shift.location_lng,
          shift_date: dateOnly(shift.shift_date),
          start_time: String(shift.start_time || '').slice(0, 5),
          end_time: String(shift.end_time || '').slice(0, 5),
          hourly_rate: shift.hourly_rate.toString(),
          spots_available: shift.spots_available.toString(),
          is_urgent: shift.is_urgent || false,
          notes: shift.notes || '',
          status: shift.status,
          spots_filled: shift.spots_filled,
        });

        setSelectedSkills(shift.required_skills || []);
      } catch (error) {
        console.error('Error:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchShift();
  }, [shiftId, user, navigate, toast]);

  const addSkill = (skill: string) => {
    if (skill && !selectedSkills.includes(skill)) {
      setSelectedSkills([...selectedSkills, skill]);
    }
    setNewSkill('');
  };

  const removeSkill = (skill: string) => {
    setSelectedSkills(selectedSkills.filter(s => s !== skill));
  };

  const validateForm = () => {
    try {
      shiftSchema.parse({
        ...formData,
        hourly_rate: parseFloat(formData.hourly_rate) || 0,
        spots_available: parseInt(formData.spots_available) || 1,
      });
      setErrors({});
      return true;
    } catch (error) {
      if (error instanceof z.ZodError) {
        const newErrors: Record<string, string> = {};
        error.errors.forEach((err) => {
          if (err.path[0]) {
            newErrors[err.path[0] as string] = err.message;
          }
        });
        setErrors(newErrors);
      }
      return false;
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!canEdit) {
      toast({
        title: 'Cannot Edit',
        description: editRestrictionReason,
        variant: 'destructive',
      });
      return;
    }

    if (!validateForm()) {
      toast({
        title: 'Validation Error',
        description: 'Please fix the errors in the form.',
        variant: 'destructive',
      });
      return;
    }

    if (!user || !shiftId) {
      toast({
        title: 'Error',
        description: 'Unable to update shift.',
        variant: 'destructive',
      });
      return;
    }

    setIsSubmitting(true);

    try {
      const updateData: Record<string, unknown> = {
        title: formData.title,
        description: formData.description || null,
        location_address: formData.location_address,
        location_lat: formData.location_lat,
        location_lng: formData.location_lng,
        required_skills: selectedSkills,
        is_urgent: formData.is_urgent,
        notes: formData.notes || null,
      };

      // Only allow changing these fields if no workers are engaged
      if (formData.spots_filled === 0) {
        updateData.shift_date = formData.shift_date;
        updateData.start_time = formData.start_time;
        updateData.end_time = formData.end_time;
        updateData.hourly_rate = parseFloat(formData.hourly_rate);
        updateData.spots_available = parseInt(formData.spots_available);
      }

      await apiClient.put(`/shifts/${shiftId}`, updateData);

      toast({
        title: 'Shift Updated!',
        description: 'Your shift has been updated successfully.',
      });

      navigate('/employer/shifts');
    } catch (error) {
      console.error('Error updating shift:', error);
      toast({
        title: 'Error Updating Shift',
        description: getApiErrorMessage(error) || 'Failed to update shift. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const calculateTotalPay = () => {
    const rate = parseFloat(formData.hourly_rate) || 0;
    if (!formData.start_time || !formData.end_time) return 0;
    
    const start = new Date(`2000-01-01T${formData.start_time}`);
    const end = new Date(`2000-01-01T${formData.end_time}`);
    let hours = (end.getTime() - start.getTime()) / (1000 * 60 * 60);
    if (hours < 0) hours += 24;
    
    return (rate * hours).toFixed(2);
  };

  const hasWorkersEngaged = formData.spots_filled > 0;

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center min-h-[400px]">
          <Loader2 className="w-8 h-8 animate-spin text-accent" />
        </div>
      </DashboardLayout>
    );
  }

  if (!canEdit) {
    return (
      <DashboardLayout>
        <div className="max-w-4xl mx-auto space-y-6">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <h1 className="font-display text-2xl font-bold text-foreground">
              Cannot Edit Shift
            </h1>
          </div>
          <Alert variant="destructive">
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>{editRestrictionReason}</AlertDescription>
          </Alert>
          <Button onClick={() => navigate('/employer/shifts')}>
            Back to Shifts
          </Button>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div>
            <h1 className="font-display text-2xl lg:text-3xl font-bold text-foreground">
              Edit Shift
            </h1>
            <p className="text-muted-foreground mt-1">
              Update the shift details
            </p>
          </div>
        </div>

        {hasWorkersEngaged && (
          <Alert>
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              {formData.spots_filled} worker(s) have been assigned to this shift. 
              Date, time, and pay rate cannot be changed to protect their agreement.
            </AlertDescription>
          </Alert>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Basic Info */}
          <Card className="border-border">
            <CardHeader>
              <CardTitle className="font-display text-lg">Basic Information</CardTitle>
              <CardDescription>Update the role details</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="title">Job Title *</Label>
                <Input
                  id="title"
                  placeholder="e.g., Warehouse Associate, Event Staff, Retail Associate"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className={errors.title ? 'border-destructive' : ''}
                />
                {errors.title && <p className="text-xs text-destructive">{errors.title}</p>}
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  placeholder="Describe the role, responsibilities, and what workers can expect..."
                  rows={4}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                />
              </div>

              <div className="flex items-center justify-between p-4 rounded-lg bg-cta/10 border border-cta/20">
                <div className="flex items-center gap-3">
                  <Zap className="w-5 h-5 text-cta" />
                  <div>
                    <p className="font-medium text-foreground">Mark as Urgent</p>
                    <p className="text-sm text-muted-foreground">Urgent shifts get priority visibility</p>
                  </div>
                </div>
                <Switch
                  checked={formData.is_urgent}
                  onCheckedChange={(checked) => setFormData({ ...formData, is_urgent: checked })}
                />
              </div>
            </CardContent>
          </Card>

          {/* Location */}
          <Card className="border-border">
            <CardHeader>
              <CardTitle className="font-display text-lg flex items-center gap-2">
                <MapPin className="w-5 h-5 text-accent" />
                Location
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <Label htmlFor="location">Work Address *</Label>
                <AddressAutocomplete
                  value={formData.location_address}
                  onChange={(address, lat, lng) => setFormData({ 
                    ...formData, 
                    location_address: address,
                    location_lat: lat ?? null,
                    location_lng: lng ?? null
                  })}
                  placeholder="Start typing an address..."
                  error={!!errors.location_address}
                />
                {errors.location_address && <p className="text-xs text-destructive">{errors.location_address}</p>}
              </div>
            </CardContent>
          </Card>

          {/* Schedule */}
          <Card className={`border-border ${hasWorkersEngaged ? 'opacity-60' : ''}`}>
            <CardHeader>
              <CardTitle className="font-display text-lg flex items-center gap-2">
                <Calendar className="w-5 h-5 text-accent" />
                Schedule
                {hasWorkersEngaged && (
                  <Badge variant="secondary" className="ml-2">Locked</Badge>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="shift_date">Date *</Label>
                <Input
                  id="shift_date"
                  type="date"
                  value={formData.shift_date}
                  onChange={(e) => setFormData({ ...formData, shift_date: e.target.value })}
                  className={errors.shift_date ? 'border-destructive' : ''}
                  disabled={hasWorkersEngaged}
                />
                {errors.shift_date && <p className="text-xs text-destructive">{errors.shift_date}</p>}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="start_time">Start Time *</Label>
                  <Input
                    id="start_time"
                    type="time"
                    value={formData.start_time}
                    onChange={(e) => setFormData({ ...formData, start_time: e.target.value })}
                    className={errors.start_time ? 'border-destructive' : ''}
                    disabled={hasWorkersEngaged}
                  />
                  {errors.start_time && <p className="text-xs text-destructive">{errors.start_time}</p>}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="end_time">End Time *</Label>
                  <Input
                    id="end_time"
                    type="time"
                    value={formData.end_time}
                    onChange={(e) => setFormData({ ...formData, end_time: e.target.value })}
                    className={errors.end_time ? 'border-destructive' : ''}
                    disabled={hasWorkersEngaged}
                  />
                  {errors.end_time && <p className="text-xs text-destructive">{errors.end_time}</p>}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Pay & Workers */}
          <Card className={`border-border ${hasWorkersEngaged ? 'opacity-60' : ''}`}>
            <CardHeader>
              <CardTitle className="font-display text-lg flex items-center gap-2">
                <DollarSign className="w-5 h-5 text-success" />
                Pay & Workers Needed
                {hasWorkersEngaged && (
                  <Badge variant="secondary" className="ml-2">Locked</Badge>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="hourly_rate">Hourly Rate ($) *</Label>
                  <div className="relative">
                    <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      id="hourly_rate"
                      type="number"
                      min="1"
                      step="0.50"
                      placeholder="25.00"
                      className={`pl-8 ${errors.hourly_rate ? 'border-destructive' : ''}`}
                      value={formData.hourly_rate}
                      onChange={(e) => setFormData({ ...formData, hourly_rate: e.target.value })}
                      disabled={hasWorkersEngaged}
                    />
                  </div>
                  {errors.hourly_rate && <p className="text-xs text-destructive">{errors.hourly_rate}</p>}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="spots">Workers Needed *</Label>
                  <div className="relative">
                    <Users className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      id="spots"
                      type="number"
                      min="1"
                      max="100"
                      className={`pl-8 ${errors.spots_available ? 'border-destructive' : ''}`}
                      value={formData.spots_available}
                      onChange={(e) => setFormData({ ...formData, spots_available: e.target.value })}
                      disabled={hasWorkersEngaged}
                    />
                  </div>
                  {errors.spots_available && <p className="text-xs text-destructive">{errors.spots_available}</p>}
                </div>
              </div>

              {formData.hourly_rate && formData.start_time && formData.end_time && (
                <div className="p-4 rounded-lg bg-success/10 border border-success/20">
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Estimated Total Pay (per worker)</span>
                    <span className="text-2xl font-display font-bold text-success">
                      ${calculateTotalPay()}
                    </span>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Skills */}
          <Card className="border-border">
            <CardHeader>
              <CardTitle className="font-display text-lg">Required Skills</CardTitle>
              <CardDescription>Select skills workers need for this shift</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-wrap gap-2">
                {commonSkills.map((skill) => (
                  <button
                    key={skill}
                    type="button"
                    onClick={() => selectedSkills.includes(skill) ? removeSkill(skill) : addSkill(skill)}
                    className={`px-3 py-1.5 rounded-full text-sm font-medium transition-all ${
                      selectedSkills.includes(skill)
                        ? 'bg-accent text-accent-foreground'
                        : 'bg-secondary text-secondary-foreground hover:bg-secondary/80'
                    }`}
                  >
                    {skill}
                  </button>
                ))}
              </div>

              <div className="flex gap-2">
                <Input
                  placeholder="Add custom skill..."
                  value={newSkill}
                  onChange={(e) => setNewSkill(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addSkill(newSkill);
                    }
                  }}
                />
                <Button type="button" variant="outline" onClick={() => addSkill(newSkill)}>
                  <Plus className="w-4 h-4" />
                </Button>
              </div>

              {selectedSkills.length > 0 && (
                <div className="pt-2">
                  <p className="text-sm text-muted-foreground mb-2">Selected skills:</p>
                  <div className="flex flex-wrap gap-2">
                    {selectedSkills.map((skill) => (
                      <Badge key={skill} variant="secondary" className="gap-1">
                        {skill}
                        <button type="button" onClick={() => removeSkill(skill)}>
                          <X className="w-3 h-3" />
                        </button>
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Notes */}
          <Card className="border-border">
            <CardHeader>
              <CardTitle className="font-display text-lg">Additional Notes</CardTitle>
              <CardDescription>Any other information for workers</CardDescription>
            </CardHeader>
            <CardContent>
              <Textarea
                placeholder="Dress code, parking instructions, what to bring..."
                rows={3}
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              />
            </CardContent>
          </Card>

          {/* Submit */}
          <div className="flex justify-end gap-4">
            <Button type="button" variant="outline" onClick={() => navigate(-1)}>
              Cancel
            </Button>
            <Button type="submit" variant="cta" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                'Save Changes'
              )}
            </Button>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
};

export default EditShift;
