import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { apiClient, getApiErrorMessage } from '@/api/client';
import { ShieldOff, Loader2, CheckCircle } from 'lucide-react';

const ResetMFA = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const [status, setStatus] = useState<'idle' | 'working' | 'done' | 'error'>(token ? 'working' : 'idle');
  const [message, setMessage] = useState(
    token ? 'Disabling two-factor authentication…' : 'This page completes an MFA reset from an email link.'
  );

  useEffect(() => {
    if (!token) return;
    (async () => {
      try {
        const res = await apiClient.post('/auth/mfa/reset', { token });
        setStatus('done');
        setMessage(res.data?.data?.message || 'Two-factor authentication has been disabled.');
      } catch (error: any) {
        setStatus('error');
        setMessage(getApiErrorMessage(error) || 'This reset link is invalid or has expired.');
      }
    })();
  }, [token]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          {status === 'done' ? (
            <CheckCircle className="w-12 h-12 mx-auto text-success" />
          ) : (
            <ShieldOff className="w-12 h-12 mx-auto text-muted-foreground" />
          )}
          <CardTitle>Reset two-factor authentication</CardTitle>
          <CardDescription>{message}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3 items-center">
          {status === 'working' && <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />}
          <Button onClick={() => navigate('/auth')} className="w-full" asChild={false}>
            Go to Login
          </Button>
          <Link to="/" className="text-sm text-muted-foreground hover:text-foreground">Back to home</Link>
        </CardContent>
      </Card>
    </div>
  );
};

export default ResetMFA;
