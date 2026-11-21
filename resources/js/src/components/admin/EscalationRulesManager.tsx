import { useState, useEffect } from 'react';
import { apiClient, getApiErrorMessage, unwrapData } from '@/api/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Plus, Edit2, Trash2, Settings } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface EscalationRule {
  id: string;
  name: string;
  condition_type: string;
  condition_value: Record<string, unknown>;
  escalation_action: string;
  action_params: Record<string, unknown>;
  is_active: boolean;
  priority_order: number;
}

const RULES_SETTING_KEY = 'dispute_escalation_rules';

const parseSettingValue = (value: unknown) => {
  if (typeof value === 'string') {
    try {
      return JSON.parse(value);
    } catch {
      return value;
    }
  }
  return value;
};

export const EscalationRulesManager = () => {
  const [rules, setRules] = useState<EscalationRule[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<EscalationRule | null>(null);
  const { toast } = useToast();

  const [formData, setFormData] = useState({
    name: '',
    condition_type: 'time_based',
    condition_value: '',
    escalation_action: 'escalate_level',
    action_params: '',
    priority_order: 0,
  });

  useEffect(() => {
    fetchRules();
  }, []);

  const fetchRules = async () => {
    setLoading(true);
    try {
      const rows = unwrapData<Array<{ key: string; value: unknown }>>(
        await apiClient.get('/platform-settings')
      ) || [];
      const row = rows.find((r) => r.key === RULES_SETTING_KEY);
      const parsed = parseSettingValue(row?.value);
      setRules(Array.isArray(parsed) ? (parsed as EscalationRule[]) : []);
    } catch (error) {
      console.error('Error fetching rules:', error);
    }
    setLoading(false);
  };

  const persistRules = async (nextRules: EscalationRule[]) => {
    unwrapData(
      await apiClient.put('/platform-settings', {
        settings: { [RULES_SETTING_KEY]: nextRules },
      })
    );
    setRules(nextRules);
  };

  const handleSubmit = async () => {
    try {
      const ruleData: EscalationRule = {
        id: editingRule?.id || `${Date.now()}-${Math.random().toString(36).slice(2)}`,
        name: formData.name,
        condition_type: formData.condition_type,
        condition_value: JSON.parse(formData.condition_value || '{}'),
        escalation_action: formData.escalation_action,
        action_params: JSON.parse(formData.action_params || '{}'),
        is_active: editingRule?.is_active ?? true,
        priority_order: formData.priority_order,
      };

      const nextRules = editingRule
        ? rules.map((r) => (r.id === editingRule.id ? ruleData : r))
        : [...rules, ruleData];

      await persistRules(nextRules);
      toast({ title: editingRule ? 'Rule updated successfully' : 'Rule created successfully' });
      setDialogOpen(false);
      resetForm();
    } catch (error) {
      console.error('Error saving rule:', error);
      toast({
        title: 'Error saving rule',
        description: getApiErrorMessage(error) || 'Please check your JSON format',
        variant: 'destructive',
      });
    }
  };

  const toggleRule = async (rule: EscalationRule) => {
    try {
      const nextRules = rules.map((r) =>
        r.id === rule.id ? { ...r, is_active: !r.is_active } : r
      );
      await persistRules(nextRules);
    } catch (error) {
      toast({ title: 'Error', description: getApiErrorMessage(error), variant: 'destructive' });
    }
  };

  const deleteRule = async (ruleId: string) => {
    try {
      await persistRules(rules.filter((r) => r.id !== ruleId));
      toast({ title: 'Rule deleted' });
    } catch (error) {
      toast({ title: 'Error', description: getApiErrorMessage(error), variant: 'destructive' });
    }
  };

  const openEditDialog = (rule: EscalationRule) => {
    setEditingRule(rule);
    setFormData({
      name: rule.name,
      condition_type: rule.condition_type,
      condition_value: JSON.stringify(rule.condition_value, null, 2),
      escalation_action: rule.escalation_action,
      action_params: JSON.stringify(rule.action_params, null, 2),
      priority_order: rule.priority_order,
    });
    setDialogOpen(true);
  };

  const resetForm = () => {
    setEditingRule(null);
    setFormData({
      name: '',
      condition_type: 'time_based',
      condition_value: '',
      escalation_action: 'escalate_level',
      action_params: '',
      priority_order: 0,
    });
  };

  const getConditionTypeLabel = (type: string) => {
    switch (type) {
      case 'time_based':
        return 'Time Based';
      case 'amount_based':
        return 'Amount Based';
      case 'dispute_type':
        return 'Dispute Type';
      default:
        return type;
    }
  };

  const getActionLabel = (action: string) => {
    switch (action) {
      case 'escalate_level':
        return 'Escalate Level';
      case 'notify_admin':
        return 'Notify Admin';
      case 'auto_resolve':
        return 'Auto Resolve';
      default:
        return action;
    }
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="flex items-center gap-2">
          <Settings className="h-5 w-5" />
          Escalation Rules
        </CardTitle>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={resetForm}>
              <Plus className="h-4 w-4 mr-2" />
              Add Rule
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>
                {editingRule ? 'Edit Escalation Rule' : 'Create Escalation Rule'}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4 mt-4">
              <div>
                <Label>Rule Name</Label>
                <Input
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  placeholder="24h SLA Warning"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Condition Type</Label>
                  <Select
                    value={formData.condition_type}
                    onValueChange={(value) =>
                      setFormData({ ...formData, condition_type: value })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="time_based">Time Based</SelectItem>
                      <SelectItem value="amount_based">Amount Based</SelectItem>
                      <SelectItem value="dispute_type">Dispute Type</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label>Action</Label>
                  <Select
                    value={formData.escalation_action}
                    onValueChange={(value) =>
                      setFormData({ ...formData, escalation_action: value })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="escalate_level">Escalate Level</SelectItem>
                      <SelectItem value="notify_admin">Notify Admin</SelectItem>
                      <SelectItem value="auto_resolve">Auto Resolve</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div>
                <Label>Condition Value (JSON)</Label>
                <Input
                  value={formData.condition_value}
                  onChange={(e) =>
                    setFormData({ ...formData, condition_value: e.target.value })
                  }
                  placeholder='{"hours": 20}'
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Examples: {"{"}"hours": 20{"}"}, {"{"}"min_amount": 500{"}"}, {"{"}"types": ["fraud"]{"}"} 
                </p>
              </div>

              <div>
                <Label>Action Parameters (JSON)</Label>
                <Input
                  value={formData.action_params}
                  onChange={(e) =>
                    setFormData({ ...formData, action_params: e.target.value })
                  }
                  placeholder='{"target_level": 2}'
                />
              </div>

              <div>
                <Label>Priority Order</Label>
                <Input
                  type="number"
                  value={formData.priority_order}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      priority_order: parseInt(e.target.value) || 0,
                    })
                  }
                />
              </div>

              <Button onClick={handleSubmit} className="w-full">
                {editingRule ? 'Update Rule' : 'Create Rule'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </CardHeader>
      <CardContent>
        {loading ? (
          <p className="text-center text-muted-foreground py-8">Loading...</p>
        ) : rules.length === 0 ? (
          <p className="text-center text-muted-foreground py-8">
            No escalation rules configured
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Condition</TableHead>
                <TableHead>Action</TableHead>
                <TableHead>Priority</TableHead>
                <TableHead>Active</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rules.map((rule) => (
                <TableRow key={rule.id}>
                  <TableCell className="font-medium">{rule.name}</TableCell>
                  <TableCell>
                    <Badge variant="outline">
                      {getConditionTypeLabel(rule.condition_type)}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant="secondary">
                      {getActionLabel(rule.escalation_action)}
                    </Badge>
                  </TableCell>
                  <TableCell>{rule.priority_order}</TableCell>
                  <TableCell>
                    <Switch
                      checked={rule.is_active}
                      onCheckedChange={() => toggleRule(rule)}
                    />
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => openEditDialog(rule)}
                      >
                        <Edit2 className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => deleteRule(rule.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
};
