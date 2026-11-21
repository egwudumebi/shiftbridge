import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Eye, EyeOff, Shield, ArrowLeft, Loader2, Smartphone, Key, Copy, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Logo } from '@/components/layout/Logo';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { z } from 'zod';
import { MFAVerification } from '@/components/auth/MFAVerification';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from '@/components/ui/input-otp';

const loginSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

type AuthStep = 'credentials' | 'mfa-verify' | 'mfa-setup' | 'backup-codes' | 'backup-verify';

const AdminLogin = () => {
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [authStep, setAuthStep] = useState<AuthStep>('credentials');
  const [mfaCode, setMfaCode] = useState('');
  const [qrCode, setQrCode] = useState<string | null>(null);
  const [factorId, setFactorId] = useState<string | null>(null);
  const [challengeId, setChallengeId] = useState<string | null>(null);
  const [backupCodes, setBackupCodes] = useState<string[]>([]);
  const [backupCodeInput, setBackupCodeInput] = useState('');
  const [mfaChallenge, setMfaChallenge] = useState<string | null>(null);
  
  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });

  const { login, isAuthenticated, role, isLoading, completeMfa, logout } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  // Redirect if already authenticated as admin
  useEffect(() => {
    if (isAuthenticated && role && !isLoading) {
      if (role === 'admin' || role === 'super_admin') {
        navigate('/admin', { replace: true });
      } else {
        toast({
          title: 'Access Denied',
          description: 'You do not have admin privileges.',
          variant: 'destructive',
        });
        const dashboard = role === 'employer' ? '/employer' : '/worker';
        navigate(dashboard, { replace: true });
      }
    }
  }, [isAuthenticated, role, isLoading, navigate, toast]);

  const validateForm = () => {
    try {
      loginSchema.parse(formData);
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

  const generateBackupCodes = async () => {
    // Authenticator MFA is not enabled on the Laravel port.
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);

    try {
      const { error, mfaRequired, challenge } = await login(formData.email, formData.password);
      
      if (error) {
        if (error.message.includes('Invalid login credentials') || error.message.includes('Invalid credentials')) {
          toast({
            title: 'Login failed',
            description: 'Invalid email or password. Please try again.',
            variant: 'destructive',
          });
        } else {
          toast({
            title: 'Login failed',
            description: error.message,
            variant: 'destructive',
          });
        }
        return;
      }

      if (mfaRequired && challenge) {
        setMfaChallenge(challenge);
        return;
      }

      // Redirect is handled by the auth useEffect (admin and super_admin).
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Something went wrong. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const enrollMFA = async () => {
    // Authenticator MFA is not enabled on the Laravel port.
  };

  const verifyMFA = async () => {
    // Authenticator MFA is not enabled on the Laravel port.
  };

  const verifyBackupCode = async () => {
    // Authenticator MFA is not enabled on the Laravel port.
  };

  const copyBackupCodes = () => {
    const codesText = backupCodes.join('\n');
    navigator.clipboard.writeText(codesText);
    setCopiedCodes(true);
    toast({
      title: 'Copied!',
      description: 'Backup codes copied to clipboard.',
    });
    setTimeout(() => setCopiedCodes(false), 2000);
  };

  const finishSetup = async () => {
    setAuthStep('credentials');
  };

  useEffect(() => {
    if (mfaCode.length === 6 && (authStep === 'mfa-verify' || authStep === 'mfa-setup')) {
      verifyMFA();
    }
  }, [mfaCode]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-accent" />
      </div>
    );
  }

  if (mfaChallenge) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <MFAVerification
          challenge={mfaChallenge}
          onSuccess={(payload) => {
            completeMfa(payload);
            setMfaChallenge(null);
          }}
          onCancel={() => {
            setMfaChallenge(null);
            logout();
          }}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex">
      {/* MFA Setup Dialog */}
      <Dialog open={authStep === 'mfa-setup'} onOpenChange={() => {}}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Smartphone className="w-5 h-5" />
              Set Up Two-Factor Authentication
            </DialogTitle>
            <DialogDescription>
              Scan this QR code with your authenticator app (Google Authenticator, Authy, etc.)
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col items-center gap-6 py-4">
            {qrCode && (
              <div className="p-4 bg-white rounded-lg">
                <img src={qrCode} alt="MFA QR Code" className="w-48 h-48" />
              </div>
            )}
            <div className="w-full space-y-2">
              <Label>Enter the 6-digit code from your app</Label>
              <InputOTP
                maxLength={6}
                value={mfaCode}
                onChange={setMfaCode}
                disabled={isSubmitting}
              >
                <InputOTPGroup className="w-full justify-center">
                  <InputOTPSlot index={0} />
                  <InputOTPSlot index={1} />
                  <InputOTPSlot index={2} />
                  <InputOTPSlot index={3} />
                  <InputOTPSlot index={4} />
                  <InputOTPSlot index={5} />
                </InputOTPGroup>
              </InputOTP>
            </div>
            {isSubmitting && (
              <div className="flex items-center gap-2 text-muted-foreground">
                <Loader2 className="w-4 h-4 animate-spin" />
                Verifying...
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Backup Codes Dialog */}
      <Dialog open={authStep === 'backup-codes'} onOpenChange={() => {}}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Key className="w-5 h-5" />
              Save Your Backup Codes
            </DialogTitle>
            <DialogDescription>
              Store these codes securely. Each code can only be used once if you lose access to your authenticator app.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-4 py-4">
            <div className="bg-muted rounded-lg p-4">
              <div className="grid grid-cols-2 gap-2 font-mono text-sm">
                {backupCodes.map((code, index) => (
                  <div key={index} className="bg-background rounded px-3 py-2 text-center">
                    {code}
                  </div>
                ))}
              </div>
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                className="flex-1"
                onClick={copyBackupCodes}
              >
                {copiedCodes ? (
                  <>
                    <Check className="w-4 h-4 mr-2" />
                    Copied!
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4 mr-2" />
                    Copy Codes
                  </>
                )}
              </Button>
              <Button
                className="flex-1"
                onClick={finishSetup}
              >
                I've Saved These Codes
              </Button>
            </div>
            <p className="text-xs text-muted-foreground text-center">
              Warning: You won't be able to see these codes again. Make sure to save them now.
            </p>
          </div>
        </DialogContent>
      </Dialog>

      {/* MFA Verify Dialog */}
      <Dialog open={authStep === 'mfa-verify'} onOpenChange={() => {}}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Shield className="w-5 h-5" />
              Two-Factor Authentication
            </DialogTitle>
            <DialogDescription>
              Enter the 6-digit code from your authenticator app
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col items-center gap-6 py-4">
            <InputOTP
              maxLength={6}
              value={mfaCode}
              onChange={setMfaCode}
              disabled={isSubmitting}
            >
              <InputOTPGroup className="w-full justify-center">
                <InputOTPSlot index={0} />
                <InputOTPSlot index={1} />
                <InputOTPSlot index={2} />
                <InputOTPSlot index={3} />
                <InputOTPSlot index={4} />
                <InputOTPSlot index={5} />
              </InputOTPGroup>
            </InputOTP>
            {isSubmitting && (
              <div className="flex items-center gap-2 text-muted-foreground">
                <Loader2 className="w-4 h-4 animate-spin" />
                Verifying...
              </div>
            )}
            <div className="flex flex-col gap-2 w-full">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setAuthStep('backup-verify')}
              >
                <Key className="w-4 h-4 mr-2" />
                Use a backup code instead
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setAuthStep('credentials');
                  setMfaCode('');
                }}
              >
                Cancel and go back
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Backup Code Verify Dialog */}
      <Dialog open={authStep === 'backup-verify'} onOpenChange={() => {}}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Key className="w-5 h-5" />
              Use Backup Code
            </DialogTitle>
            <DialogDescription>
              Enter one of your backup codes to sign in
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-4 py-4">
            <div className="space-y-2">
              <Label>Backup Code</Label>
              <Input
                value={backupCodeInput}
                onChange={(e) => setBackupCodeInput(e.target.value.toUpperCase())}
                placeholder="XXXXXXXX"
                className="font-mono text-center text-lg tracking-wider"
                maxLength={8}
                disabled={isSubmitting}
              />
            </div>
            <Button
              onClick={verifyBackupCode}
              disabled={isSubmitting || backupCodeInput.length < 8}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Verifying...
                </>
              ) : (
                'Verify Backup Code'
              )}
            </Button>
            <div className="flex flex-col gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setAuthStep('mfa-verify');
                  setBackupCodeInput('');
                }}
              >
                <Smartphone className="w-4 h-4 mr-2" />
                Use authenticator app instead
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setAuthStep('credentials');
                  setBackupCodeInput('');
                }}
              >
                Cancel and go back
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Left Side - Form */}
      <div className="flex-1 flex flex-col p-8 lg:p-12">
        <div className="flex items-center justify-between mb-12">
          <Logo />
          <Link to="/">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back
            </Button>
          </Link>
        </div>

        <div className="flex-1 flex items-center justify-center">
          <div className="w-full max-w-md">
            <div className="text-center mb-8">
              <div className="w-16 h-16 rounded-2xl bg-destructive/10 mx-auto mb-4 flex items-center justify-center">
                <Shield className="w-8 h-8 text-destructive" />
              </div>
              <h1 className="font-display text-3xl font-bold text-foreground mb-2">
                Admin Portal
              </h1>
              <p className="text-muted-foreground">
                Secure access for platform administrators
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="admin@example.com"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className={errors.email ? 'border-destructive' : ''}
                />
                {errors.email && (
                  <p className="text-xs text-destructive">{errors.email}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="••••••••"
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    className={errors.password ? 'border-destructive' : ''}
                  />
                  <button
                    type="button"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {errors.password && (
                  <p className="text-xs text-destructive">{errors.password}</p>
                )}
              </div>

              <Button 
                type="submit" 
                variant="destructive" 
                size="lg" 
                className="w-full"
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Authenticating...
                  </>
                ) : (
                  <>
                    <Shield className="w-4 h-4 mr-2" />
                    Access Admin Portal
                  </>
                )}
              </Button>

              <p className="text-center text-sm">
                <Link to="/admin/forgot-password" className="text-accent hover:underline font-medium">
                  Forgot your password?
                </Link>
              </p>

              <p className="text-center text-sm text-muted-foreground">
                Not an admin?{' '}
                <Link to="/auth?mode=login" className="text-accent hover:underline font-medium">
                  Go to regular login
                </Link>
              </p>
            </form>
          </div>
        </div>
      </div>

      {/* Right Side - Graphic */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-destructive/90 to-destructive relative overflow-hidden">
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiNmZmZmZmYiIGZpbGwtb3BhY2l0eT0iMC4wNCI+PGNpcmNsZSBjeD0iMzAiIGN5PSIzMCIgcj0iMiIvPjwvZz48L2c+PC9zdmc+')] opacity-50" />
        
        <div className="relative flex items-center justify-center w-full p-12">
          <div className="text-center text-white">
            <div className="w-32 h-32 rounded-3xl bg-white/10 backdrop-blur-sm mx-auto mb-8 flex items-center justify-center shadow-xl">
              <Shield className="w-16 h-16" />
            </div>
            <h2 className="font-display text-3xl font-bold mb-4">
              Platform Administration
            </h2>
            <p className="text-white/80 max-w-md mb-6">
              Manage users, monitor shifts, review payments, and ensure platform integrity.
            </p>
            <div className="flex items-center justify-center gap-2 text-white/60 text-sm">
              <Smartphone className="w-4 h-4" />
              <span>Protected by Two-Factor Authentication</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminLogin;
