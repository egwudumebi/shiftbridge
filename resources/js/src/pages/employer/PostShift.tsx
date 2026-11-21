import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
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
  Loader2
} from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { apiClient, getApiErrorMessage } from '@/api/client';
import { AddressAutocomplete } from '@/components/AddressAutocomplete';
import { AIShiftTemplates } from '@/components/shifts/AIShiftTemplates';
import { ShiftPreviewDialog } from '@/components/shifts/ShiftPreviewDialog';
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

const PostShift = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user, profile } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [newSkill, setNewSkill] = useState('');
  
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
  });

  const [selectedSkills, setSelectedSkills] = useState<string[]>([]);

  const handleApplyTemplate = (template: {
    title: string;
    description: string;
    hourly_rate: number;
    required_skills: string[];
    duration_hours: number;
    notes: string;
  }) => {
    setFormData(prev => ({
      ...prev,
      title: template.title,
      description: template.description,
      hourly_rate: template.hourly_rate.toString(),
      notes: template.notes,
    }));
    setSelectedSkills(template.required_skills);
  };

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
    
    if (!validateForm()) {
      toast({
        title: 'Validation Error',
        description: 'Please fix the errors in the form.',
        variant: 'destructive',
      });
      return;
    }

    if (!user) {
      toast({
        title: 'Not authenticated',
        description: 'Please log in to post a shift.',
        variant: 'destructive',
      });
      return;
    }

    setIsSubmitting(true);

    try {
      await apiClient.post('/shifts', {
        title: formData.title,
        description: formData.description || null,
        location_address: formData.location_address,
        location_lat: formData.location_lat,
        location_lng: formData.location_lng,
        shift_date: formData.shift_date,
        start_time: formData.start_time,
        end_time: formData.end_time,
        hourly_rate: parseFloat(formData.hourly_rate),
        spots_available: parseInt(formData.spots_available),
        required_skills: selectedSkills,
        is_urgent: formData.is_urgent,
        notes: formData.notes || null,
        status: 'open',
      });

      toast({
        title: 'Shift Posted!',
        description: 'Your shift has been published and is now visible to workers.',
      });

      navigate('/employer/shifts');
    } catch (error) {
      console.error('Error creating shift:', error);
      toast({
        title: 'Error Creating Shift',
        description: getApiErrorMessage(error) || 'Failed to create shift. Please try again.',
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
    if (hours < 0) hours += 24; // Handle overnight shifts
    
    return (rate * hours).toFixed(2);
  };

  return (
    <DashboardLayout>
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <div>
              <h1 className="font-display text-2xl lg:text-3xl font-bold text-foreground">
                Post a New Shift
              </h1>
              <p className="text-muted-foreground mt-1">
                Fill in the details to find qualified workers
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <ShiftPreviewDialog 
              shiftData={{
                title: formData.title,
                description: formData.description,
                location_address: formData.location_address,
                shift_date: formData.shift_date,
                start_time: formData.start_time,
                end_time: formData.end_time,
                hourly_rate: formData.hourly_rate,
                spots_available: formData.spots_available,
                is_urgent: formData.is_urgent,
                required_skills: selectedSkills,
                notes: formData.notes,
              }}
              employerName={profile?.company_name || 'Your Company'}
            />
            <AIShiftTemplates onSelectTemplate={handleApplyTemplate} />
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Basic Info */}
          <Card className="border-border">
            <CardHeader>
              <CardTitle className="font-display text-lg">Basic Information</CardTitle>
              <CardDescription>What role are you hiring for?</CardDescription>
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
                {formData.location_lat && formData.location_lng && (
                  <p className="text-xs text-success flex items-center gap-1">
                    <MapPin className="w-3 h-3" />
                    Location coordinates captured for accurate distance matching
                  </p>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Schedule */}
          <Card className="border-border">
            <CardHeader>
              <CardTitle className="font-display text-lg flex items-center gap-2">
                <Calendar className="w-5 h-5 text-accent" />
                Schedule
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
                  min={(() => {
                    const now = new Date();
                    const year = now.getFullYear();
                    const month = String(now.getMonth() + 1).padStart(2, '0');
                    const day = String(now.getDate()).padStart(2, '0');
                    return `${year}-${month}-${day}`;
                  })()}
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
                  />
                  {errors.end_time && <p className="text-xs text-destructive">{errors.end_time}</p>}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Pay & Workers */}
          <Card className="border-border">
            <CardHeader>
              <CardTitle className="font-display text-lg flex items-center gap-2">
                <DollarSign className="w-5 h-5 text-success" />
                Pay & Workers Needed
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
                <div className="flex flex-wrap gap-2 pt-2 border-t border-border">
                  <span className="text-sm text-muted-foreground w-full mb-1">Selected:</span>
                  {selectedSkills.map((skill) => (
                    <Badge key={skill} variant="secondary" className="gap-1">
                      {skill}
                      <button type="button" onClick={() => removeSkill(skill)}>
                        <X className="w-3 h-3" />
                      </button>
                    </Badge>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Notes */}
          <Card className="border-border">
            <CardHeader>
              <CardTitle className="font-display text-lg">Additional Notes</CardTitle>
              <CardDescription>Any other information workers should know</CardDescription>
            </CardHeader>
            <CardContent>
              <Textarea
                placeholder="Parking instructions, dress code, what to bring..."
                rows={3}
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              />
            </CardContent>
          </Card>

          {/* Submit */}
          <div className="flex gap-4 justify-end">
            <Button type="button" variant="outline" onClick={() => navigate(-1)}>
              Cancel
            </Button>
            <Button type="submit" variant="cta" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Publishing...
                </>
              ) : (
                'Publish Shift'
              )}
            </Button>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
};

export default PostShift;
