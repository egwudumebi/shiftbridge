import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { Eye, EyeOff, Users, Briefcase, Shield, ArrowLeft, Gift, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Logo } from '@/components/layout/Logo';
import { useAuth, UserRole } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { z } from 'zod';
import { MFAVerification } from '@/components/auth/MFAVerification';

const loginSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

const signupSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  firstName: z.string().min(1, 'First name is required').max(50),
  lastName: z.string().min(1, 'Last name is required').max(50),
  companyName: z.string().optional(),
  referralCode: z.string().optional(),
});

const employerSignupSchema = signupSchema.extend({
  companyName: z.string().min(2, 'Company name is required for employers'),
});

const Auth = () => {
  const [searchParams] = useSearchParams();
  const mode = searchParams.get('mode') || 'login';
  const roleParam = searchParams.get('role') as UserRole | null;
  
  const [isLogin, setIsLogin] = useState(mode === 'login');
  const [showPassword, setShowPassword] = useState(false);
  const [selectedRole, setSelectedRole] = useState<UserRole | null>(roleParam);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  
  // MFA state
  const [showMFA, setShowMFA] = useState(false);
  const [mfaChallenge, setMfaChallenge] = useState<string | null>(null);
  
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    firstName: '',
    lastName: '',
    companyName: '',
    referralCode: '',
  });

  const { login, signup, logout, isAuthenticated, role, isLoading, completeMfa } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  // Note: Redirect handled in useEffect below after role is fetched

  useEffect(() => {
    setIsLogin(mode === 'login');
    setErrors({});
  }, [mode]);

  useEffect(() => {
    if (roleParam) {
      setSelectedRole(roleParam);
    }
  }, [roleParam]);

  const validateForm = () => {
    try {
      if (isLogin) {
        loginSchema.parse(formData);
      } else {
        if (!selectedRole) {
          setErrors({ role: 'Please select a role' });
          return false;
        }
        // Use employer schema if employer role selected
        if (selectedRole === 'employer') {
          employerSignupSchema.parse(formData);
        } else {
          signupSchema.parse(formData);
        }
      }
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

  // Redirect to dashboard once authenticated with role
  useEffect(() => {
    if (isAuthenticated && role) {
      const dashboard = role === 'employer' ? '/employer' : 
        (role === 'admin' || role === 'super_admin') ? '/admin' : '/worker';
      navigate(dashboard, { replace: true });
    }
  }, [isAuthenticated, role, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);

    try {
      if (isLogin) {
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
          setIsSubmitting(false);
          return;
        }

        if (mfaRequired && challenge) {
          setMfaChallenge(challenge);
          setShowMFA(true);
          setIsSubmitting(false);
          return;
        }
        
        toast({
          title: 'Welcome back!',
          description: 'You have successfully logged in.',
        });
        // Don't set isSubmitting to false - keep showing loader until redirect
      } else {
        const { error } = await signup({
          email: formData.email,
          password: formData.password,
          firstName: formData.firstName,
          lastName: formData.lastName,
          role: selectedRole!,
          companyName: formData.companyName || undefined,
          referralCode: formData.referralCode || undefined,
        });
        
        if (error) {
          if (error.message.includes('already registered')) {
            toast({
              title: 'Account exists',
              description: 'An account with this email already exists. Please log in instead.',
              variant: 'destructive',
            });
          } else {
            toast({
              title: 'Signup failed',
              description: error.message,
              variant: 'destructive',
            });
          }
          setIsSubmitting(false);
          return;
        }
        
        toast({
          title: 'Account created!',
          description: 'Welcome to ShiftBridge.',
        });
        // Don't set isSubmitting to false - keep showing loader until redirect
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Something went wrong. Please try again.',
        variant: 'destructive',
      });
      setIsSubmitting(false);
    }
  };

  const roles = [
    {
      id: 'worker' as UserRole,
      title: 'Find Work',
      description: 'Browse shifts, apply, and get paid',
      icon: <Users className="w-6 h-6" />,
    },
    {
      id: 'employer' as UserRole,
      title: 'Hire Workers',
      description: 'Post shifts and find qualified workers',
      icon: <Briefcase className="w-6 h-6" />,
    },
  ];

  // MFA Verification Screen
  if (showMFA && mfaChallenge) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <MFAVerification
          challenge={mfaChallenge}
          onSuccess={(payload) => {
            completeMfa(payload);
            toast({
              title: 'Welcome back!',
              description: 'You have successfully logged in.',
            });
            setShowMFA(false);
          }}
          onCancel={() => {
            setShowMFA(false);
            setMfaChallenge(null);
            logout();
          }}
        />
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-accent" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex">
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
              <h1 className="font-display text-3xl font-bold text-foreground mb-2">
                {isLogin ? 'Welcome Back' : 'Create Account'}
              </h1>
              <p className="text-muted-foreground">
                {isLogin 
                  ? 'Log in to access your dashboard' 
                  : 'Join ShiftBridge and start connecting'}
              </p>
            </div>

            {/* Role Selection (Signup only) */}
            {!isLogin && !selectedRole && (
              <div className="space-y-4 mb-8">
                <Label className="text-base font-medium">I want to...</Label>
                {errors.role && (
                  <p className="text-sm text-destructive">{errors.role}</p>
                )}
                <div className="grid grid-cols-2 gap-4">
                  {roles.map((role) => (
                    <button
                      key={role.id}
                      type="button"
                      onClick={() => setSelectedRole(role.id)}
                      className={`p-6 rounded-xl border-2 text-left transition-all duration-200 ${
                        selectedRole === role.id
                          ? 'border-accent bg-accent/10'
                          : 'border-border hover:border-accent/50'
                      }`}
                    >
                      <div className={`w-12 h-12 rounded-lg flex items-center justify-center mb-4 ${
                        selectedRole === role.id
                          ? 'gradient-accent text-accent-foreground'
                          : 'bg-secondary text-secondary-foreground'
                      }`}>
                        {role.icon}
                      </div>
                      <h3 className="font-semibold text-foreground mb-1">{role.title}</h3>
                      <p className="text-sm text-muted-foreground">{role.description}</p>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Form */}
            {(isLogin || selectedRole) && (
              <form onSubmit={handleSubmit} className="space-y-5">
                {!isLogin && (
                  <>
                    <div className="flex items-center gap-2 mb-4">
                      <button
                        type="button"
                        onClick={() => setSelectedRole(null)}
                        className="text-sm text-accent hover:underline"
                      >
                        ← Change role
                      </button>
                      <span className="text-sm text-muted-foreground">
                        Signing up as {selectedRole === 'employer' ? 'an Employer' : 'a Worker'}
                      </span>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="firstName">First Name</Label>
                        <Input
                          id="firstName"
                          placeholder="John"
                          value={formData.firstName}
                          onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                          className={errors.firstName ? 'border-destructive' : ''}
                        />
                        {errors.firstName && (
                          <p className="text-xs text-destructive">{errors.firstName}</p>
                        )}
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="lastName">Last Name</Label>
                        <Input
                          id="lastName"
                          placeholder="Doe"
                          value={formData.lastName}
                          onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                          className={errors.lastName ? 'border-destructive' : ''}
                        />
                        {errors.lastName && (
                          <p className="text-xs text-destructive">{errors.lastName}</p>
                        )}
                      </div>
                    </div>
                  </>
                )}

                {!isLogin && selectedRole === 'employer' && (
                  <div className="space-y-2">
                    <Label htmlFor="companyName">Company Name *</Label>
                    <Input
                      id="companyName"
                      placeholder="Acme Inc."
                      value={formData.companyName}
                      onChange={(e) => setFormData({ ...formData, companyName: e.target.value })}
                      className={errors.companyName ? 'border-destructive' : ''}
                    />
                    {errors.companyName && (
                      <p className="text-xs text-destructive">{errors.companyName}</p>
                    )}
                  </div>
                )}

                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="john@example.com"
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

                {!isLogin && selectedRole === 'worker' && (
                  <div className="space-y-2">
                    <Label htmlFor="referralCode" className="flex items-center gap-2">
                      <Gift className="w-4 h-4 text-accent" />
                      Referral Code (Optional)
                    </Label>
                    <Input
                      id="referralCode"
                      placeholder="Enter code"
                      value={formData.referralCode}
                      onChange={(e) => setFormData({ ...formData, referralCode: e.target.value })}
                    />
                  </div>
                )}

                <Button 
                  type="submit" 
                  variant="cta" 
                  size="lg" 
                  className="w-full"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Please wait...
                    </>
                  ) : (
                    isLogin ? 'Log In' : 'Create Account'
                  )}
                </Button>

                {isLogin && (
                  <p className="text-center text-sm">
                    <Link to="/forgot-password" className="text-accent hover:underline font-medium">
                      Forgot your password?
                    </Link>
                  </p>
                )}

                <p className="text-center text-sm text-muted-foreground">
                  {isLogin ? "Don't have an account? " : 'Already have an account? '}
                  <button
                    type="button"
                    onClick={() => {
                      setIsLogin(!isLogin);
                      setSelectedRole(null);
                      setErrors({});
                    }}
                    className="text-accent hover:underline font-medium"
                  >
                    {isLogin ? 'Sign Up' : 'Log In'}
                  </button>
                </p>
              </form>
            )}
          </div>
        </div>
      </div>

      {/* Right Side - Graphic */}
      <div className="hidden lg:flex lg:w-1/2 gradient-hero relative overflow-hidden">
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiNmZmZmZmYiIGZpbGwtb3BhY2l0eT0iMC4wNCI+PGNpcmNsZSBjeD0iMzAiIGN5PSIzMCIgcj0iMiIvPjwvZz48L2c+PC9zdmc+')] opacity-50" />
        
        <div className="relative flex items-center justify-center w-full p-12">
          <div className="text-center text-primary-foreground">
            <div className="w-32 h-32 rounded-3xl gradient-accent mx-auto mb-8 flex items-center justify-center shadow-glow">
              {selectedRole === 'employer' ? (
                <Briefcase className="w-16 h-16" />
              ) : (
                <Users className="w-16 h-16" />
              )}
            </div>
            <h2 className="font-display text-3xl font-bold mb-4">
              {selectedRole === 'employer' 
                ? 'Find the Perfect Match'
                : 'Your Next Opportunity Awaits'}
            </h2>
            <p className="text-primary-foreground/80 max-w-md">
              {selectedRole === 'employer'
                ? 'Access a pool of verified, skilled workers ready to fill your shifts instantly.'
                : 'Browse hundreds of shifts, set your schedule, and get paid fast.'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Auth;
