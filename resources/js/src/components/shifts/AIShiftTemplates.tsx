import { useState } from 'react';
import { Sparkles, Loader2, Clock, DollarSign, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from '@/components/ui/dialog';
import { apiClient, getApiErrorMessage, unwrapData } from '@/api/client';
import { useToast } from '@/hooks/use-toast';

interface ShiftTemplate {
  id: string;
  title: string;
  description: string;
  hourly_rate: number;
  required_skills: string[];
  duration_hours: number;
  notes: string;
}

interface AIShiftTemplatesProps {
  onSelectTemplate: (template: ShiftTemplate) => void;
}

const industries = [
  { value: 'warehouse', label: 'Warehouse & Logistics' },
  { value: 'retail', label: 'Retail & Sales' },
  { value: 'hospitality', label: 'Hospitality & Events' },
  { value: 'food_service', label: 'Food Service' },
  { value: 'healthcare', label: 'Healthcare' },
  { value: 'construction', label: 'Construction & Labor' },
  { value: 'manufacturing', label: 'Manufacturing' },
  { value: 'office', label: 'Office & Admin' },
  { value: 'security', label: 'Security' },
  { value: 'cleaning', label: 'Cleaning & Janitorial' },
];

const roleTypes = [
  { value: 'general_labor', label: 'General Labor' },
  { value: 'skilled_trade', label: 'Skilled Trade' },
  { value: 'customer_service', label: 'Customer Service' },
  { value: 'supervisor', label: 'Supervisor/Lead' },
  { value: 'specialist', label: 'Specialist' },
  { value: 'entry_level', label: 'Entry Level' },
];

const BUILTIN_TEMPLATES: Record<string, ShiftTemplate[]> = {
  warehouse: [
    {
      id: 'wh-picker',
      title: 'Warehouse Picker',
      description: 'Pick, scan, and stage orders in a high-volume warehouse. Comfortable on feet with handheld scanners.',
      hourly_rate: 18,
      required_skills: ['Order picking', 'RF scanner', 'Lifting'],
      duration_hours: 8,
      notes: 'Steel-toe shoes required. Peak season overtime possible.',
    },
    {
      id: 'wh-packer',
      title: 'Warehouse Packer',
      description: 'Pack outbound orders, verify counts, and prep pallets for shipping.',
      hourly_rate: 17,
      required_skills: ['Packing', 'Inventory', 'Attention to detail'],
      duration_hours: 8,
      notes: 'Standing role with repetitive packing tasks.',
    },
    {
      id: 'wh-loader',
      title: 'Loading Dock Associate',
      description: 'Load and unload trailers, stage freight, and keep the dock clear.',
      hourly_rate: 19,
      required_skills: ['Loading', 'Pallet jack', 'Safety'],
      duration_hours: 8,
      notes: 'Forklift certification is a plus.',
    },
  ],
  retail: [
    {
      id: 'rt-sales',
      title: 'Retail Sales Associate',
      description: 'Greet customers, restock floors, and run the register during peak hours.',
      hourly_rate: 16,
      required_skills: ['Customer service', 'POS', 'Merchandising'],
      duration_hours: 6,
      notes: 'Weekend availability preferred.',
    },
    {
      id: 'rt-stock',
      title: 'Retail Stock Associate',
      description: 'Unload shipments, replenish shelves, and keep backstock organized.',
      hourly_rate: 16.5,
      required_skills: ['Stocking', 'Lifting', 'Inventory'],
      duration_hours: 8,
      notes: 'Early morning or overnight coverage.',
    },
  ],
  hospitality: [
    {
      id: 'ev-setup',
      title: 'Event Setup Crew',
      description: 'Set tables, chairs, staging, and décor for events; strike the room after guests leave.',
      hourly_rate: 20,
      required_skills: ['Event setup', 'Teamwork', 'Lifting'],
      duration_hours: 6,
      notes: 'Nights and weekends common.',
    },
    {
      id: 'ev-staff',
      title: 'Event Staff',
      description: 'Direct guests, check tickets, and support hospitality during live events.',
      hourly_rate: 18,
      required_skills: ['Customer service', 'Crowd support', 'Communication'],
      duration_hours: 5,
      notes: 'Black attire typically required.',
    },
  ],
  food_service: [
    {
      id: 'fs-prep',
      title: 'Kitchen Prep Cook',
      description: 'Prep ingredients, maintain station cleanliness, and support line cooks during service.',
      hourly_rate: 17,
      required_skills: ['Food prep', 'Food safety', 'Kitchen'],
      duration_hours: 8,
      notes: 'Food handler card preferred.',
    },
    {
      id: 'fs-server',
      title: 'Server / Guest Support',
      description: 'Take orders, run food, and keep tables turned during busy service.',
      hourly_rate: 15,
      required_skills: ['Customer service', 'POS', 'Multitasking'],
      duration_hours: 6,
      notes: 'Tips may apply depending on venue.',
    },
  ],
  healthcare: [
    {
      id: 'hc-aide',
      title: 'Care Aide Support',
      description: 'Assist with non-clinical support, room turnover, and patient hospitality tasks.',
      hourly_rate: 21,
      required_skills: ['Patient support', 'Communication', 'Reliability'],
      duration_hours: 8,
      notes: 'Background check required.',
    },
  ],
  construction: [
    {
      id: 'cn-labor',
      title: 'General Site Labor',
      description: 'Support site cleanup, material moves, and basic labor under supervisor direction.',
      hourly_rate: 22,
      required_skills: ['General labor', 'Lifting', 'Safety'],
      duration_hours: 8,
      notes: 'PPE required. Outdoor work.',
    },
  ],
  manufacturing: [
    {
      id: 'mf-line',
      title: 'Production Line Associate',
      description: 'Operate a station on the production line, inspect quality, and meet hourly targets.',
      hourly_rate: 18.5,
      required_skills: ['Assembly', 'Quality check', 'Standing'],
      duration_hours: 8,
      notes: 'Steel-toe shoes and hearing protection.',
    },
  ],
  office: [
    {
      id: 'of-admin',
      title: 'Office Admin Support',
      description: 'Handle phones, filing, data entry, and front-desk coverage.',
      hourly_rate: 18,
      required_skills: ['Admin', 'Microsoft Office', 'Communication'],
      duration_hours: 8,
      notes: 'Business casual dress.',
    },
  ],
  security: [
    {
      id: 'sc-guard',
      title: 'Event / Site Security',
      description: 'Monitor access points, check credentials, and report incidents.',
      hourly_rate: 20,
      required_skills: ['Security', 'Observation', 'Communication'],
      duration_hours: 8,
      notes: 'License may be required depending on site.',
    },
  ],
  cleaning: [
    {
      id: 'cl-janitor',
      title: 'Janitorial / Facilities Cleaner',
      description: 'Clean floors, restrooms, and common areas on a set route.',
      hourly_rate: 16.5,
      required_skills: ['Cleaning', 'Attention to detail', 'Reliability'],
      duration_hours: 6,
      notes: 'Supplies provided. Evening shifts common.',
    },
  ],
};

export function AIShiftTemplates({ onSelectTemplate }: AIShiftTemplatesProps) {
  const [open, setOpen] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [templates, setTemplates] = useState<ShiftTemplate[]>([]);
  const [industry, setIndustry] = useState('');
  const [roleType, setRoleType] = useState('');
  const [customDescription, setCustomDescription] = useState('');
  const { toast } = useToast();

  const generateTemplates = async () => {
    if (!industry) {
      toast({
        title: 'Select an industry',
        description: 'Please select an industry to generate relevant templates.',
        variant: 'destructive',
      });
      return;
    }

    setIsGenerating(true);
    setTemplates([]);

    const industryLabel = industries.find((item) => item.value === industry)?.label || industry;
    const roleLabel = roleTypes.find((item) => item.value === roleType)?.label || roleType;

    const applyBuiltin = () => {
      const industryTemplates = BUILTIN_TEMPLATES[industry] || BUILTIN_TEMPLATES.warehouse;
      return industryTemplates.map((template, index) => ({
        ...template,
        id: `${template.id}-${roleType || 'general'}-${index}`,
        notes: [template.notes, customDescription].filter(Boolean).join(' '),
      }));
    };

    try {
      const data = unwrapData<{ templates?: ShiftTemplate[] }>(
        await apiClient.post('/shift-templates', {
          industry: industryLabel,
          role_type: roleLabel,
          description: customDescription,
        })
      );

      if (data?.templates && Array.isArray(data.templates) && data.templates.length > 0) {
        setTemplates(data.templates);
        toast({
          title: 'Templates Generated!',
          description: `${data.templates.length} shift templates created based on your criteria.`,
        });
        return;
      }

      throw new Error('Invalid response format');
    } catch (error) {
      const fallback = applyBuiltin();
      setTemplates(fallback);
      toast({
        title: 'Templates Generated',
        description: `${fallback.length} templates loaded (${getApiErrorMessage(error) || 'AI unavailable'}, using library).`,
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSelectTemplate = (template: ShiftTemplate) => {
    onSelectTemplate(template);
    setOpen(false);
    toast({
      title: 'Template Applied',
      description: `"${template.title}" template has been applied to your shift.`,
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="gap-2 border-accent/50 hover:border-accent hover:bg-accent/10">
          <Sparkles className="w-4 h-4 text-accent" />
          AI Templates
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 font-display text-xl">
            <Sparkles className="w-5 h-5 text-accent" />
            AI Shift Template Generator
          </DialogTitle>
          <DialogDescription>
            Generate professional shift templates tailored to your industry and requirements
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Configuration */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Industry *</Label>
              <Select value={industry} onValueChange={setIndustry}>
                <SelectTrigger>
                  <SelectValue placeholder="Select industry" />
                </SelectTrigger>
                <SelectContent>
                  {industries.map((ind) => (
                    <SelectItem key={ind.value} value={ind.value}>
                      {ind.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Role Type</Label>
              <Select value={roleType} onValueChange={setRoleType}>
                <SelectTrigger>
                  <SelectValue placeholder="Select role type" />
                </SelectTrigger>
                <SelectContent>
                  {roleTypes.map((role) => (
                    <SelectItem key={role.value} value={role.value}>
                      {role.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label>Additional Requirements (Optional)</Label>
            <Input
              placeholder="e.g., Must have forklift certification, bilingual preferred..."
              value={customDescription}
              onChange={(e) => setCustomDescription(e.target.value)}
            />
          </div>

          <Button 
            onClick={generateTemplates} 
            disabled={isGenerating || !industry}
            className="w-full gap-2"
          >
            {isGenerating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Generating Templates...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                Generate Templates
              </>
            )}
          </Button>

          {/* Generated Templates */}
          {templates.length > 0 && (
            <div className="space-y-4">
              <h3 className="font-display font-semibold text-lg">Generated Templates</h3>
              <div className="grid gap-4">
                {templates.map((template) => (
                  <Card 
                    key={template.id} 
                    className="border-border hover:border-accent/50 transition-colors cursor-pointer group"
                    onClick={() => handleSelectTemplate(template)}
                  >
                    <CardHeader className="pb-2">
                      <div className="flex items-start justify-between">
                        <div>
                          <CardTitle className="font-display text-lg group-hover:text-accent transition-colors">
                            {template.title}
                          </CardTitle>
                          <CardDescription className="mt-1 line-clamp-2">
                            {template.description}
                          </CardDescription>
                        </div>
                        <Button size="sm" variant="ghost" className="opacity-0 group-hover:opacity-100 transition-opacity">
                          <CheckCircle2 className="w-4 h-4 mr-1" />
                          Use
                        </Button>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground mb-3">
                        <span className="flex items-center gap-1">
                          <DollarSign className="w-4 h-4 text-success" />
                          ${template.hourly_rate}/hr
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock className="w-4 h-4 text-accent" />
                          {template.duration_hours} hours
                        </span>
                      </div>
                      
                      <div className="flex flex-wrap gap-1.5">
                        {template.required_skills.map((skill, idx) => (
                          <Badge key={idx} variant="secondary" className="text-xs">
                            {skill}
                          </Badge>
                        ))}
                      </div>
                      
                      {template.notes && (
                        <p className="text-xs text-muted-foreground mt-3 italic">
                          {template.notes}
                        </p>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          )}

          {isGenerating && (
            <div className="flex flex-col items-center justify-center py-8 text-muted-foreground">
              <Loader2 className="w-8 h-8 animate-spin mb-3 text-accent" />
              <p className="text-sm">AI is crafting personalized templates...</p>
              <p className="text-xs mt-1">This may take a few seconds</p>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
