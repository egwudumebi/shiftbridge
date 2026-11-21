import { useState, useEffect } from 'react';
import { apiClient, getApiErrorMessage, unwrapData } from '@/api/client';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Shield, ShieldCheck, ShieldOff, Loader2, Copy, Check, Key } from 'lucide-react';

export const MFAEnrollment = () => {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(true);
  const [mfaEnabled, setMfaEnabled] = useState(false);
  const [remainingCodes, setRemainingCodes] = useState(0);
  const [showEnrollDialog, setShowEnrollDialog] = useState(false);
  const [enrollStep, setEnrollStep] = useState<'qr' | 'verify'>('qr');
  const [qrCode, setQrCode] = useState<string | null>(null);
  const [secret, setSecret] = useState<string | null>(null);
  const [verifyCode, setVerifyCode] = useState('');
  const [isEnrolling, setIsEnrolling] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showUnenrollDialog, setShowUnenrollDialog] = useState(false);
  const [isUnenrolling, setIsUnenrolling] = useState(false);
  const [disablePassword, setDisablePassword] = useState('');
  const [showBackupCodes, setShowBackupCodes] = useState(false);
  const [backupCodes, setBackupCodes] = useState<string[]>([]);
  const [rotateCode, setRotateCode] = useState('');
  const [isRotating, setIsRotating] = useState(false);

  useEffect(() => {
    checkMFAStatus();
  }, []);

  const checkMFAStatus = async () => {
    setIsLoading(true);
    try {
      const data = unwrapData<{ enabled: boolean; backup_codes_remaining: number }>(await apiClient.get('/auth/mfa'));
      setMfaEnabled(!!data?.enabled);
      setRemainingCodes(data?.backup_codes_remaining || 0);
    } catch (error) {
      console.error('Error checking MFA status:', error);
    }
    setIsLoading(false);
  };

  const startEnrollment = async () => {
    setIsEnrolling(true);
    try {
      const data = unwrapData<{ secret: string; qr_code: string }>(await apiClient.post('/auth/mfa/enroll'));
      setQrCode(data?.qr_code || null);
      setSecret(data?.secret || null);
      setEnrollStep('qr');
      setShowEnrollDialog(true);
    } catch (error: any) {
      toast({
        title: 'Enrollment failed',
        description: getApiErrorMessage(error),
        variant: 'destructive',
      });
    }
    setIsEnrolling(false);
  };

  const verifyEnrollment = async () => {
    if (verifyCode.length !== 6) return;
    setIsVerifying(true);
    try {
      const data = unwrapData<{ backup_codes: string[] }>(await apiClient.post('/auth/mfa/confirm', { code: verifyCode }));
      setBackupCodes(data?.backup_codes || []);
      setShowBackupCodes(true);
      toast({ title: 'MFA enabled successfully!' });
      setShowEnrollDialog(false);
      setVerifyCode('');
      checkMFAStatus();
    } catch (error: any) {
      toast({
        title: 'Verification failed',
        description: getApiErrorMessage(error) || 'Invalid code. Please try again.',
        variant: 'destructive',
      });
    }
    setIsVerifying(false);
  };

  const unenrollMFA = async () => {
    if (!disablePassword) return;
    setIsUnenrolling(true);
    try {
      await apiClient.post('/auth/mfa/disable', { password: disablePassword });
      toast({ title: 'MFA has been disabled' });
      setShowUnenrollDialog(false);
      setDisablePassword('');
      checkMFAStatus();
    } catch (error: any) {
      toast({
        title: 'Failed to disable MFA',
        description: getApiErrorMessage(error),
        variant: 'destructive',
      });
    }
    setIsUnenrolling(false);
  };

  const rotateBackupCodes = async () => {
    if (rotateCode.length !== 6) return;
    setIsRotating(true);
    try {
      const data = unwrapData<{ backup_codes: string[] }>(await apiClient.post('/auth/mfa/backup-codes', { code: rotateCode }));
      setBackupCodes(data?.backup_codes || []);
      setRotateCode('');
      toast({ title: 'New backup codes generated' });
      checkMFAStatus();
    } catch (error: any) {
      toast({
        title: 'Could not generate codes',
        description: getApiErrorMessage(error),
        variant: 'destructive',
      });
    }
    setIsRotating(false);
  };

  const copySecret = () => {
    if (secret) {
      navigator.clipboard.writeText(secret);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const copyBackupCodes = () => {
    navigator.clipboard.writeText(backupCodes.join('\n'));
    toast({ title: 'Backup codes copied to clipboard' });
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-8">
          <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Shield className="w-5 h-5 text-accent" />
              <div>
                <CardTitle className="text-lg">Two-Factor Authentication</CardTitle>
                <CardDescription>Add an extra layer of security to your account</CardDescription>
              </div>
            </div>
            {mfaEnabled ? (
              <Badge className="bg-green-500/20 text-green-500">
                <ShieldCheck className="w-3 h-3 mr-1" />
                Enabled
              </Badge>
            ) : (
              <Badge variant="secondary">
                <ShieldOff className="w-3 h-3 mr-1" />
                Disabled
              </Badge>
            )}
          </div>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground mb-4">
            {mfaEnabled
              ? `Your account is protected with two-factor authentication. ${remainingCodes} backup code${remainingCodes === 1 ? '' : 's'} remaining.`
              : 'Protect your account by requiring a verification code from your authenticator app in addition to your password.'}
          </p>
          {mfaEnabled ? (
            <div className="flex gap-2 flex-wrap">
              <Button variant="outline" onClick={() => setShowBackupCodes(true)}>
                <Key className="w-4 h-4 mr-2" />
                Backup Codes
              </Button>
              <Button variant="destructive" onClick={() => setShowUnenrollDialog(true)}>
                Disable MFA
              </Button>
            </div>
          ) : (
            <Button onClick={startEnrollment} disabled={isEnrolling}>
              {isEnrolling && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Enable MFA
            </Button>
          )}
        </CardContent>
      </Card>

      <Dialog open={showEnrollDialog} onOpenChange={setShowEnrollDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Set Up Two-Factor Authentication</DialogTitle>
            <DialogDescription>
              {enrollStep === 'qr'
                ? 'Scan the QR code with your authenticator app (Google Authenticator, Authy, etc.)'
                : 'Enter the 6-digit code from your authenticator app'}
            </DialogDescription>
          </DialogHeader>
          {enrollStep === 'qr' ? (
            <div className="space-y-4">
              {qrCode && (
                <div className="flex justify-center">
                  <img src={qrCode} alt="MFA QR Code" className="w-48 h-48 rounded-lg bg-white p-2" />
                </div>
              )}
              <div className="space-y-2">
                <Label className="text-sm text-muted-foreground">Can't scan? Enter this code manually:</Label>
                <div className="flex gap-2">
                  <Input value={secret || ''} readOnly className="font-mono text-sm" />
                  <Button variant="outline" size="icon" onClick={copySecret}>
                    {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  </Button>
                </div>
              </div>
              <Button className="w-full" onClick={() => setEnrollStep('verify')}>Continue</Button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="verify-code">Verification Code</Label>
                <Input
                  id="verify-code"
                  placeholder="000000"
                  value={verifyCode}
                  onChange={(e) => setVerifyCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  className="text-center text-2xl tracking-widest font-mono"
                  maxLength={6}
                />
              </div>
              <DialogFooter className="gap-2 sm:gap-0">
                <Button variant="outline" onClick={() => setEnrollStep('qr')}>Back</Button>
                <Button onClick={verifyEnrollment} disabled={verifyCode.length !== 6 || isVerifying}>
                  {isVerifying && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                  Verify & Enable
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={showBackupCodes} onOpenChange={setShowBackupCodes}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Backup Codes</DialogTitle>
            <DialogDescription>
              Save these codes in a safe place. You can use them to sign in if you lose access to your authenticator app.
            </DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-2 p-4 bg-muted rounded-lg font-mono text-sm">
            {backupCodes.length > 0 ? (
              backupCodes.map((code, i) => (
                <div key={i} className="text-center py-1">{code}</div>
              ))
            ) : (
              <p className="col-span-2 text-center text-muted-foreground">
                Codes are shown once when generated. Enter a 6-digit authenticator code below to create a new set.
              </p>
            )}
          </div>
          {backupCodes.length > 0 && (
            <Button variant="outline" onClick={copyBackupCodes}>
              <Copy className="w-4 h-4 mr-2" />
              Copy All Codes
            </Button>
          )}
          <div className="space-y-2">
            <Label>Generate new codes</Label>
            <div className="flex gap-2">
              <Input
                placeholder="000000"
                value={rotateCode}
                onChange={(e) => setRotateCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                className="font-mono tracking-widest"
                maxLength={6}
              />
              <Button onClick={rotateBackupCodes} disabled={rotateCode.length !== 6 || isRotating}>
                {isRotating ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Generate'}
              </Button>
            </div>
          </div>
          <DialogFooter>
            <Button onClick={() => setShowBackupCodes(false)}>Done</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={showUnenrollDialog} onOpenChange={setShowUnenrollDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Disable Two-Factor Authentication?</AlertDialogTitle>
            <AlertDialogDescription>
              Enter your password to remove the extra security layer. You'll only need your password to sign in.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <Input
            type="password"
            placeholder="Current password"
            value={disablePassword}
            onChange={(e) => setDisablePassword(e.target.value)}
          />
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={unenrollMFA}
              className="bg-destructive text-destructive-foreground"
              disabled={isUnenrolling || !disablePassword}
            >
              {isUnenrolling && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Disable MFA
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};
