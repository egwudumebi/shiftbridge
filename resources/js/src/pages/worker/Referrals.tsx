import { useState, useEffect } from 'react';
import { Copy, Share2, Users, DollarSign, Clock, Gift, CheckCircle } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/contexts/AuthContext';
import { apiClient, getApiErrorMessage, unwrapData } from '@/api/client';
import { toast } from 'sonner';

interface Referral {
  id: string;
  referral_code: string;
  referred_user_id: string | null;
  status: string;
  created_at: string;
  used_at: string | null;
  expires_at: string;
}

const Referrals = () => {
  const { user } = useAuth();
  const [referralCode, setReferralCode] = useState<string | null>(null);
  const [referrals, setReferrals] = useState<Referral[]>([]);
  const [totalCommissions, setTotalCommissions] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      fetchReferralData();
    }
  }, [user]);

  const fetchReferralData = async () => {
    try {
      const data = unwrapData<{
        referral_code?: string | null;
        referrals?: Referral[];
        total_commissions?: number;
      }>(await apiClient.get('/referrals'));
      setReferralCode(data?.referral_code || null);
      setReferrals(data?.referrals || []);
      setTotalCommissions(Number(data?.total_commissions || 0));
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  const generateReferralCode = async () => {
    try {
      const created = unwrapData<{ referral_code: string }>(await apiClient.post('/referrals/generate'));
      setReferralCode(created?.referral_code || null);
      toast.success('Referral code generated!');
      fetchReferralData();
    } catch (error: any) {
      console.error('Error generating code:', error);
      toast.error(getApiErrorMessage(error) || 'Failed to generate referral code');
    }
  };

  const copyToClipboard = () => {
    if (referralCode) {
      navigator.clipboard.writeText(referralCode);
      toast.success('Code copied to clipboard!');
    }
  };

  const shareReferral = () => {
    if (referralCode && navigator.share) {
      navigator.share({
        title: 'Join ShiftBridge',
        text: `Use my referral code ${referralCode} to sign up for ShiftBridge and we both benefit!`,
        url: `${window.location.origin}/auth?ref=${referralCode}`,
      });
    } else {
      copyToClipboard();
    }
  };

  const usedReferrals = referrals.filter(r => r.status === 'used');
  const pendingReferrals = referrals.filter(r => r.status === 'pending' && r.referred_user_id);

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="font-display text-2xl lg:text-3xl font-bold text-foreground">
            Referral Program
          </h1>
          <p className="text-muted-foreground mt-1">
            Earn 50% of the platform fee on every shift worked by people you refer for 180 days
          </p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="border-border">
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-accent/10 flex items-center justify-center">
                  <Users className="w-6 h-6 text-accent" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Total Referrals</p>
                  <p className="text-2xl font-display font-bold text-foreground">
                    {usedReferrals.length}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border">
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-cta/10 flex items-center justify-center">
                  <Clock className="w-6 h-6 text-cta" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Pending</p>
                  <p className="text-2xl font-display font-bold text-foreground">
                    {pendingReferrals.length}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border">
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-success/10 flex items-center justify-center">
                  <DollarSign className="w-6 h-6 text-success" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Total Earned</p>
                  <p className="text-2xl font-display font-bold text-foreground">
                    ${totalCommissions.toFixed(2)}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border">
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
                  <Gift className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Commission Rate</p>
                  <p className="text-2xl font-display font-bold text-foreground">50%</p>
                  <p className="text-xs text-muted-foreground">of platform fee</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Referral Code Card */}
        <Card className="border-border">
          <CardHeader>
            <CardTitle className="font-display">Your Referral Code</CardTitle>
            <CardDescription>
              Share this code with friends to earn 50% of the platform fee on their shifts for 180 days
            </CardDescription>
          </CardHeader>
          <CardContent>
            {referralCode ? (
              <div className="space-y-4">
                <div className="flex gap-3">
                  <Input
                    value={referralCode}
                    readOnly
                    className="font-mono text-lg font-bold tracking-widest text-center"
                  />
                  <Button variant="outline" onClick={copyToClipboard}>
                    <Copy className="w-4 h-4" />
                  </Button>
                  <Button variant="cta" onClick={shareReferral}>
                    <Share2 className="w-4 h-4 mr-2" />
                    Share
                  </Button>
                </div>
                <p className="text-sm text-muted-foreground">
                  Or share this link:{' '}
                  <span className="text-accent font-medium">
                    {window.location.origin}/auth?ref={referralCode}
                  </span>
                </p>
              </div>
            ) : (
              <Button variant="cta" onClick={generateReferralCode} disabled={loading}>
                Generate Referral Code
              </Button>
            )}
          </CardContent>
        </Card>

        {/* How It Works */}
        <Card className="border-border">
          <CardHeader>
            <CardTitle className="font-display">How It Works</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-3 gap-6">
              <div className="text-center p-4">
                <div className="w-16 h-16 rounded-full bg-accent/10 flex items-center justify-center mx-auto mb-4">
                  <Share2 className="w-8 h-8 text-accent" />
                </div>
                <h3 className="font-semibold text-foreground mb-2">1. Share Your Code</h3>
                <p className="text-sm text-muted-foreground">
                  Share your unique referral code with friends who want to join ShiftBridge
                </p>
              </div>
              <div className="text-center p-4">
                <div className="w-16 h-16 rounded-full bg-cta/10 flex items-center justify-center mx-auto mb-4">
                  <Users className="w-8 h-8 text-cta" />
                </div>
                <h3 className="font-semibold text-foreground mb-2">2. They Sign Up</h3>
                <p className="text-sm text-muted-foreground">
                  When they create an account using your code, they're linked to you
                </p>
              </div>
              <div className="text-center p-4">
                <div className="w-16 h-16 rounded-full bg-success/10 flex items-center justify-center mx-auto mb-4">
                  <DollarSign className="w-8 h-8 text-success" />
                </div>
                <h3 className="font-semibold text-foreground mb-2">3. Earn Commissions</h3>
                <p className="text-sm text-muted-foreground">
                  Earn 50% of the platform fee collected on their shifts for 180 days
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Referral History */}
        <Card className="border-border">
          <CardHeader>
            <CardTitle className="font-display">Referral History</CardTitle>
          </CardHeader>
          <CardContent>
            {usedReferrals.length > 0 ? (
              <div className="space-y-3">
                {usedReferrals.map((referral) => (
                  <div
                    key={referral.id}
                    className="flex items-center justify-between p-4 rounded-xl bg-secondary/50"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-success/10 flex items-center justify-center">
                        <CheckCircle className="w-5 h-5 text-success" />
                      </div>
                      <div>
                        <p className="font-medium text-foreground">Referral Used</p>
                        <p className="text-sm text-muted-foreground">
                          Code: {referral.referral_code}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-muted-foreground">
                        Expires: {new Date(referral.expires_at).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <Users className="w-12 h-12 mx-auto mb-3 opacity-50" />
                <p>No referrals yet. Share your code to get started!</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default Referrals;