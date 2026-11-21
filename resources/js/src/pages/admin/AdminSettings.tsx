import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import { Settings, Shield, DollarSign, Mail, Save, Loader2, Users } from 'lucide-react';
import { MFAEnrollment } from '@/components/settings/MFAEnrollment';
import { PasswordChangeDialog } from '@/components/settings/PasswordChangeDialog';
import { usePlatformSettings } from '@/hooks/usePlatformSettings';
import { Skeleton } from '@/components/ui/skeleton';

const AdminSettings = () => {
  const { settings, loading, saving, updateSetting, saveSettings } = usePlatformSettings();

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold">Platform Settings</h1>
            <p className="text-muted-foreground">Configure platform-wide settings</p>
          </div>
          <Button onClick={saveSettings} disabled={saving || loading} className="gap-2">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            {saving ? 'Saving...' : 'Save Changes'}
          </Button>
        </div>

        {loading ? (
          <div className="grid gap-6">
            {[1, 2, 3, 4].map((i) => (
              <Card key={i}>
                <CardHeader>
                  <Skeleton className="h-6 w-48" />
                  <Skeleton className="h-4 w-72" />
                </CardHeader>
                <CardContent>
                  <Skeleton className="h-20 w-full" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (

        <div className="grid gap-6">
          {/* Payment Settings */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <DollarSign className="h-5 w-5 text-primary" />
                <CardTitle>Payment Settings</CardTitle>
              </div>
              <CardDescription>Configure payment and fee structures</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="platformFee">Platform Fee (%)</Label>
                  <Input
                    id="platformFee"
                    type="number"
                    value={settings.platform_fee_percent}
                    onChange={(e) => updateSetting('platform_fee_percent', parseInt(e.target.value) || 0)}
                    min={0}
                    max={50}
                  />
                  <p className="text-sm text-muted-foreground">Fee charged on each transaction</p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="minRate">Minimum Hourly Rate ($)</Label>
                  <Input
                    id="minRate"
                    type="number"
                    value={settings.min_hourly_rate}
                    onChange={(e) => updateSetting('min_hourly_rate', parseInt(e.target.value) || 0)}
                    min={0}
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="maxRate">Maximum Hourly Rate ($)</Label>
                  <Input
                    id="maxRate"
                    type="number"
                    value={settings.max_hourly_rate}
                    onChange={(e) => updateSetting('max_hourly_rate', parseInt(e.target.value) || 0)}
                    min={0}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Referral Settings */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Users className="h-5 w-5 text-primary" />
                <CardTitle>Referral Program</CardTitle>
              </div>
              <CardDescription>Configure referral commission rates</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="referralCommission">Referral Commission (% of Platform Fee)</Label>
                <Input
                  id="referralCommission"
                  type="number"
                  value={settings.referral_commission_percent}
                  onChange={(e) => updateSetting('referral_commission_percent', parseInt(e.target.value) || 0)}
                  min={0}
                  max={100}
                />
                <p className="text-sm text-muted-foreground">
                  Percentage of the platform fee paid to referrers when their referred workers complete shifts. 
                  Currently set to {settings.referral_commission_percent}% of the {settings.platform_fee_percent}% platform fee.
                </p>
              </div>
              
              <Separator />
              
              {/* Payout Preview Calculator */}
              <div className="rounded-lg border bg-muted/50 p-4 space-y-3">
                <h4 className="font-medium text-sm">Payout Preview</h4>
                <p className="text-xs text-muted-foreground">
                  Example calculation for a $100 worker shift value:
                </p>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div className="text-muted-foreground">Worker Shift Value:</div>
                  <div className="font-medium">$100.00</div>
                  
                  <div className="text-muted-foreground">Platform Fee ({settings.platform_fee_percent}% of shift value):</div>
                  <div className="font-medium">+${(100 * settings.platform_fee_percent / 100).toFixed(2)}</div>
                  
                  <div className="text-muted-foreground font-medium border-t pt-2">Employer Pays:</div>
                  <div className="font-medium border-t pt-2">${(100 + (100 * settings.platform_fee_percent / 100)).toFixed(2)}</div>
                  
                  <div className="text-muted-foreground">Worker Receives:</div>
                  <div className="font-medium text-green-600">$100.00</div>
                  
                  <div className="text-muted-foreground">Referral Commission ({settings.referral_commission_percent}% of fee):</div>
                  <div className="font-medium text-primary">
                    ${((100 * settings.platform_fee_percent / 100) * settings.referral_commission_percent / 100).toFixed(2)}
                  </div>
                  
                  <div className="text-muted-foreground">Platform Net Revenue:</div>
                  <div className="font-medium">
                    ${((100 * settings.platform_fee_percent / 100) - ((100 * settings.platform_fee_percent / 100) * settings.referral_commission_percent / 100)).toFixed(2)}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* User Approval Settings */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Shield className="h-5 w-5 text-primary" />
                <CardTitle>User Approval</CardTitle>
              </div>
              <CardDescription>Configure user registration and approval settings</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Auto-Approve Workers</Label>
                  <p className="text-sm text-muted-foreground">
                    Automatically approve new worker registrations
                  </p>
                </div>
                <Switch
                  checked={settings.auto_approve_workers}
                  onCheckedChange={(checked) => updateSetting('auto_approve_workers', checked)}
                />
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Auto-Approve Employers</Label>
                  <p className="text-sm text-muted-foreground">
                    Automatically approve new employer registrations
                  </p>
                </div>
                <Switch
                  checked={settings.auto_approve_employers}
                  onCheckedChange={(checked) => updateSetting('auto_approve_employers', checked)}
                />
              </div>
            </CardContent>
          </Card>


          {/* Support Settings */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Mail className="h-5 w-5 text-primary" />
                <CardTitle>Support</CardTitle>
              </div>
              <CardDescription>Configure support contact information</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="supportEmail">Support Email</Label>
                <Input
                  id="supportEmail"
                  type="email"
                  value={settings.support_email}
                  onChange={(e) => updateSetting('support_email', e.target.value)}
                />
              </div>
            </CardContent>
          </Card>

          {/* System Settings */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Settings className="h-5 w-5 text-primary" />
                <CardTitle>System</CardTitle>
              </div>
              <CardDescription>System-wide settings</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Maintenance Mode</Label>
                  <p className="text-sm text-muted-foreground">
                    Enable maintenance mode to prevent user access
                  </p>
                </div>
                <Switch
                  checked={settings.maintenance_mode}
                  onCheckedChange={(checked) => updateSetting('maintenance_mode', checked)}
                />
              </div>
            </CardContent>
          </Card>

          {/* Account Security */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Shield className="h-5 w-5 text-primary" />
                <CardTitle>Account Security</CardTitle>
              </div>
              <CardDescription>Manage your admin account security</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Password</Label>
                  <p className="text-sm text-muted-foreground">
                    Change your admin password
                  </p>
                </div>
                <PasswordChangeDialog />
              </div>
              <Separator />
              <MFAEnrollment />
            </CardContent>
          </Card>
        </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default AdminSettings;
