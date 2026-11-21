import { useState } from 'react';
import { apiClient, getApiErrorMessage } from '@/api/client';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Shield, Loader2, Key, Mail } from 'lucide-react';

interface MFAVerificationProps {
  challenge: string;
  onSuccess: (payload: { token: string; user: any }) => void;
  onCancel: () => void;
}

export const MFAVerification = ({ challenge, onSuccess, onCancel }: MFAVerificationProps) => {
  const { toast } = useToast();
  const [code, setCode] = useState('');
  const [backupCode, setBackupCode] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [activeTab, setActiveTab] = useState('authenticator');
  const [showRecoveryDialog, setShowRecoveryDialog] = useState(false);
  const [recoveryEmail, setRecoveryEmail] = useState('');
  const [isRequestingReset, setIsRequestingReset] = useState(false);
  const [resetRequested, setResetRequested] = useState(false);

  const verifyTOTP = async () => {
    if (code.length !== 6) return;
    setIsVerifying(true);
    try {
      const res = await apiClient.post('/auth/mfa/challenge', { challenge, code });
      onSuccess(res.data.data);
    } catch (error: any) {
      toast({
        title: 'Verification failed',
        description: getApiErrorMessage(error) || 'Invalid code. Please try again.',
        variant: 'destructive',
      });
    }
    setIsVerifying(false);
  };

  const verifyBackupCode = async () => {
    if (!backupCode.trim()) return;
    setIsVerifying(true);
    try {
      const res = await apiClient.post('/auth/mfa/challenge', {
        challenge,
        backup_code: backupCode.trim(),
      });
      onSuccess(res.data.data);
    } catch (error: any) {
      toast({
        title: 'Invalid backup code',
        description: getApiErrorMessage(error) || 'The code is invalid or has already been used.',
        variant: 'destructive',
      });
    }
    setIsVerifying(false);
  };

  const requestMFAReset = async () => {
    if (!recoveryEmail.trim()) return;
    setIsRequestingReset(true);
    try {
      await apiClient.post('/auth/mfa/reset-request', { email: recoveryEmail.trim() });
      setResetRequested(true);
      toast({
        title: 'Reset link sent',
        description: 'If this email is registered, you will receive a reset link shortly.',
      });
    } catch (error: any) {
      toast({
        title: 'Request failed',
        description: getApiErrorMessage(error) || 'Failed to send reset link. Please try again.',
        variant: 'destructive',
      });
    }
    setIsRequestingReset(false);
  };

  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader className="text-center">
        <div className="w-12 h-12 rounded-full bg-accent/20 flex items-center justify-center mx-auto mb-4">
          <Shield className="w-6 h-6 text-accent" />
        </div>
        <CardTitle>Two-Factor Authentication</CardTitle>
        <CardDescription>
          Enter the code from your authenticator app to continue
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-2 mb-6">
            <TabsTrigger value="authenticator">Authenticator</TabsTrigger>
            <TabsTrigger value="backup">Backup Code</TabsTrigger>
          </TabsList>

          <TabsContent value="authenticator" className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="totp-code">6-digit code</Label>
              <Input
                id="totp-code"
                placeholder="000000"
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                className="text-center text-2xl tracking-widest font-mono"
                maxLength={6}
                autoComplete="one-time-code"
                autoFocus
              />
            </div>
            <Button className="w-full" onClick={verifyTOTP} disabled={code.length !== 6 || isVerifying}>
              {isVerifying && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Verify
            </Button>
          </TabsContent>

          <TabsContent value="backup" className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="backup-code">Backup code</Label>
              <Input
                id="backup-code"
                placeholder="XXXXXXXX"
                value={backupCode}
                onChange={(e) => setBackupCode(e.target.value.toUpperCase())}
                className="text-center tracking-widest font-mono"
                maxLength={8}
              />
              <p className="text-xs text-muted-foreground">
                <Key className="w-3 h-3 inline mr-1" />
                Each backup code can only be used once
              </p>
            </div>
            <Button className="w-full" onClick={verifyBackupCode} disabled={!backupCode.trim() || isVerifying}>
              {isVerifying && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Verify Backup Code
            </Button>
          </TabsContent>
        </Tabs>

        <div className="mt-6 pt-4 border-t border-border">
          <button
            type="button"
            onClick={() => setShowRecoveryDialog(true)}
            className="w-full text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            <Mail className="w-4 h-4 inline mr-2" />
            Lost access to authenticator and backup codes?
          </button>
        </div>

        <Button variant="ghost" className="w-full mt-4" onClick={onCancel}>
          Cancel
        </Button>
      </CardContent>

      <Dialog open={showRecoveryDialog} onOpenChange={setShowRecoveryDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reset Two-Factor Authentication</DialogTitle>
            <DialogDescription>
              {resetRequested
                ? 'Check your email for a link to reset your MFA settings.'
                : 'Enter your email address to receive a link to disable MFA on your account.'}
            </DialogDescription>
          </DialogHeader>
          {!resetRequested ? (
            <>
              <div className="space-y-2">
                <Label htmlFor="recovery-email">Email address</Label>
                <Input
                  id="recovery-email"
                  type="email"
                  placeholder="you@example.com"
                  value={recoveryEmail}
                  onChange={(e) => setRecoveryEmail(e.target.value)}
                />
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setShowRecoveryDialog(false)}>Cancel</Button>
                <Button onClick={requestMFAReset} disabled={!recoveryEmail.trim() || isRequestingReset}>
                  {isRequestingReset && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                  Send Reset Link
                </Button>
              </DialogFooter>
            </>
          ) : (
            <DialogFooter>
              <Button onClick={() => { setShowRecoveryDialog(false); setResetRequested(false); setRecoveryEmail(''); }}>
                Close
              </Button>
            </DialogFooter>
          )}
        </DialogContent>
      </Dialog>
    </Card>
  );
};
