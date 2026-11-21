import { useState, useEffect } from 'react';
import { 
  CreditCard, 
  DollarSign, 
  CheckCircle,
  Clock,
  ArrowUpRight,
  Shield,
  ExternalLink,
  RefreshCw,
  Scale
} from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { apiClient, getApiErrorMessage, unwrapData } from '@/api/client';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { useSearchParams } from 'react-router-dom';
import { DisputeManagement } from '@/components/payments/DisputeManagement';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { EscrowStatusBadge } from '@/components/payments/EscrowStatusBadge';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Progress } from '@/components/ui/progress';

interface StripeAccountStatus {
  hasAccount: boolean;
  accountId?: string;
  onboardingComplete: boolean;
  payoutsEnabled: boolean;
  detailsSubmitted: boolean;
}

const Payments = () => {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const [accountStatus, setAccountStatus] = useState<StripeAccountStatus | null>(null);
  const [payments, setPayments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [settingUp, setSettingUp] = useState(false);
  const [selectedPaymentId, setSelectedPaymentId] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      checkAccountStatus();
      fetchPayments();
    }
  }, [user]);

  useEffect(() => {
    if (searchParams.get('success') === 'true') {
      toast.success('Stripe account setup completed!');
      checkAccountStatus();
    }
    if (searchParams.get('refresh') === 'true') {
      checkAccountStatus();
    }
  }, [searchParams]);

  const checkAccountStatus = async () => {
    try {
      const data = unwrapData<StripeAccountStatus>(await apiClient.get('/stripe/connect'));
      setAccountStatus(data || { hasAccount: false, onboardingComplete: false, payoutsEnabled: false, detailsSubmitted: false });
    } catch (error) {
      console.error('Error checking account:', error);
      setAccountStatus({ hasAccount: false, onboardingComplete: false, payoutsEnabled: false, detailsSubmitted: false });
    }
  };

  const fetchPayments = async () => {
    try {
      const data = unwrapData<any[]>(await apiClient.get('/payments')) || [];
      setPayments(data);
    } catch (error) {
      console.error('Error fetching payments:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSetupAccount = async () => {
    setSettingUp(true);
    try {
      const data = unwrapData<{ url?: string | null; onboarded?: boolean }>(await apiClient.post('/stripe/connect'));
      if (data?.url) {
        window.open(data.url, '_blank');
      } else {
        toast.success('Payment account is ready to receive payouts.');
        await checkAccountStatus();
      }
    } catch (error) {
      console.error('Error setting up account:', error);
      toast.error(getApiErrorMessage(error) || 'Failed to set up payment account. Please try again.');
    } finally {
      setSettingUp(false);
    }
  };

  const totalEarnings = payments.reduce((sum, p) => sum + Number(p.worker_payout || 0), 0);
  const pendingAmount = payments
    .filter(p => p.status === 'paid')
    .reduce((sum, p) => sum + Number(p.worker_payout || 0), 0);
  const receivedAmount = payments
    .filter(p => p.status === 'transferred')
    .reduce((sum, p) => sum + Number(p.worker_payout || 0), 0);
  const inEscrowAmount = payments
    .filter(p => p.escrow_status === 'held')
    .reduce((sum, p) => sum + Number(p.worker_payout || 0), 0);

  // Helper functions for escrow progress
  const getEscrowProgress = (heldAt: string | null, releaseAt: string | null) => {
    if (!heldAt || !releaseAt) return 0;
    const held = new Date(heldAt).getTime();
    const release = new Date(releaseAt).getTime();
    const now = Date.now();
    
    if (now >= release) return 100;
    if (now <= held) return 0;
    
    return Math.round(((now - held) / (release - held)) * 100);
  };

  const getTimeRemaining = (releaseAt: string | null) => {
    if (!releaseAt) return null;
    const release = new Date(releaseAt).getTime();
    const now = Date.now();
    
    if (now >= release) return 'Ready for release';
    
    const hoursRemaining = Math.ceil((release - now) / (1000 * 60 * 60));
    if (hoursRemaining <= 1) return 'Less than 1 hour';
    return `~${hoursRemaining} hours remaining`;
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-display text-2xl lg:text-3xl font-bold text-foreground">
              Payments
            </h1>
            <p className="text-muted-foreground mt-1">
              Manage your payment account and view earnings
            </p>
          </div>
          <Button variant="outline" onClick={checkAccountStatus}>
            <RefreshCw className="w-4 h-4 mr-2" />
            Refresh
          </Button>
        </div>

        {/* Payment Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card className="border-border">
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-success/10 flex items-center justify-center">
                  <DollarSign className="w-6 h-6 text-success" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Total Earned</p>
                  <p className="text-2xl font-display font-bold text-foreground">
                    ${totalEarnings.toFixed(2)}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border">
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-blue-500/10 flex items-center justify-center">
                  <Shield className="w-6 h-6 text-blue-600" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">In Escrow</p>
                  <p className="text-2xl font-display font-bold text-foreground">
                    ${inEscrowAmount.toFixed(2)}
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
                    ${pendingAmount.toFixed(2)}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border">
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-accent/10 flex items-center justify-center">
                  <CheckCircle className="w-6 h-6 text-accent" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Received</p>
                  <p className="text-2xl font-display font-bold text-foreground">
                    ${receivedAmount.toFixed(2)}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="payments" className="space-y-4">
          <TabsList>
            <TabsTrigger value="payments">Payments</TabsTrigger>
            <TabsTrigger value="disputes">Disputes</TabsTrigger>
          </TabsList>

          <TabsContent value="payments">
            <div className="grid lg:grid-cols-3 gap-6">
              {/* Stripe Connect Account */}
              <div className="lg:col-span-1">
                <Card className="border-border">
                  <CardHeader>
                    <CardTitle className="font-display flex items-center gap-2">
                      <CreditCard className="w-5 h-5" />
                      Payment Account
                    </CardTitle>
                    <CardDescription>
                      Connect your bank account to receive payouts
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    {accountStatus?.onboardingComplete ? (
                      <div className="space-y-4">
                        <div className="p-4 rounded-xl bg-success/10 border border-success/20">
                          <div className="flex items-center gap-3">
                            <CheckCircle className="w-8 h-8 text-success" />
                            <div>
                              <p className="font-medium text-foreground">Account Active</p>
                              <p className="text-sm text-muted-foreground">Ready to receive payouts</p>
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <Shield className="w-4 h-4" />
                          <span>Secured by Stripe</span>
                        </div>
                        <Button variant="outline" className="w-full" onClick={handleSetupAccount}>
                          <ExternalLink className="w-4 h-4 mr-2" />
                          Manage Account
                        </Button>
                      </div>
                    ) : accountStatus?.hasAccount ? (
                      <div className="space-y-4">
                        <div className="p-4 rounded-xl bg-cta/10 border border-cta/20">
                          <div className="flex items-center gap-3">
                            <Clock className="w-8 h-8 text-cta" />
                            <div>
                              <p className="font-medium text-foreground">Setup Incomplete</p>
                              <p className="text-sm text-muted-foreground">Complete your account setup</p>
                            </div>
                          </div>
                        </div>
                        <Button className="w-full" onClick={handleSetupAccount} disabled={settingUp}>
                          {settingUp ? 'Loading...' : 'Complete Setup'}
                        </Button>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        <p className="text-sm text-muted-foreground">
                          Set up your payment account to receive automatic payouts after completing shifts.
                        </p>
                        <div className="flex items-center gap-2 p-3 rounded-lg bg-secondary/50">
                          <Shield className="w-4 h-4 text-muted-foreground" />
                          <p className="text-xs text-muted-foreground">
                            Powered by Stripe for secure payments
                          </p>
                        </div>
                        <Button className="w-full" onClick={handleSetupAccount} disabled={settingUp}>
                          {settingUp ? 'Setting up...' : 'Set Up Payment Account'}
                        </Button>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>

              {/* Transaction History */}
              <div className="lg:col-span-2">
                <Card className="border-border">
                  <CardHeader>
                    <CardTitle className="font-display">Payment History</CardTitle>
                  </CardHeader>
                  <CardContent>
                    {loading ? (
                      <p className="text-muted-foreground">Loading...</p>
                    ) : payments.length === 0 ? (
                      <p className="text-muted-foreground text-center py-8">No payments yet</p>
                    ) : (
                      <TooltipProvider>
                        <div className="space-y-3">
                          {payments.map((payment) => {
                            const isInEscrow = payment.escrow_status === 'held';
                            const escrowProgress = getEscrowProgress(payment.escrow_held_at, payment.release_eligible_at);
                            const timeRemaining = getTimeRemaining(payment.release_eligible_at);
                            
                            return (
                              <div
                                key={payment.id}
                                className="p-4 rounded-xl bg-secondary/50"
                              >
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center gap-4">
                                    <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                                      payment.status === 'transferred' ? 'bg-success/10' : 
                                      isInEscrow ? 'bg-blue-500/10' : 'bg-cta/10'
                                    }`}>
                                      {payment.status === 'transferred' ? (
                                        <ArrowUpRight className="w-5 h-5 text-success" />
                                      ) : isInEscrow ? (
                                        <Shield className="w-5 h-5 text-blue-600" />
                                      ) : (
                                        <Clock className="w-5 h-5 text-cta" />
                                      )}
                                    </div>
                                    <div>
                                      <p className="font-medium text-foreground">Shift Payment</p>
                                      <p className="text-sm text-muted-foreground">
                                        {new Date(payment.created_at).toLocaleDateString()}
                                      </p>
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-3">
                                    <div className="text-right flex flex-col items-end gap-1">
                                      <p className="font-display font-bold text-foreground">
                                        ${Number(payment.worker_payout).toFixed(2)}
                                      </p>
                                      {payment.escrow_status && payment.escrow_status !== 'none' ? (
                                        <Tooltip>
                                          <TooltipTrigger>
                                            <EscrowStatusBadge status={payment.escrow_status} size="sm" />
                                          </TooltipTrigger>
                                          <TooltipContent>
                                            {payment.escrow_status === 'held' && (
                                              <div className="text-sm">
                                                <p>Payment is securely held in escrow</p>
                                                {timeRemaining && <p className="text-muted-foreground">{timeRemaining}</p>}
                                              </div>
                                            )}
                                            {payment.escrow_status === 'released' && <p>Payment has been released to your account</p>}
                                            {payment.escrow_status === 'disputed' && <p>This payment is under dispute review</p>}
                                          </TooltipContent>
                                        </Tooltip>
                                      ) : (
                                        <Badge 
                                          variant="secondary" 
                                          className={payment.status === 'transferred' 
                                            ? 'bg-success/10 text-success' 
                                            : 'bg-cta/10 text-cta'
                                          }
                                        >
                                          {payment.status === 'transferred' ? 'Received' : 'Processing'}
                                        </Badge>
                                      )}
                                    </div>
                                    <Dialog>
                                      <DialogTrigger asChild>
                                        <Button
                                          variant="ghost"
                                          size="sm"
                                          onClick={() => setSelectedPaymentId(payment.id)}
                                        >
                                          <Scale className="w-4 h-4" />
                                        </Button>
                                      </DialogTrigger>
                                      <DialogContent className="max-w-2xl">
                                        <DialogHeader>
                                          <DialogTitle>Payment Disputes</DialogTitle>
                                        </DialogHeader>
                                        <DisputeManagement paymentId={payment.id} />
                                      </DialogContent>
                                    </Dialog>
                                  </div>
                                </div>
                                
                                {/* Escrow Progress Bar */}
                                {isInEscrow && (
                                  <div className="mt-3 pt-3 border-t border-border/50">
                                    <div className="flex items-center justify-between text-xs text-muted-foreground mb-1">
                                      <span>Release progress</span>
                                      <span>{timeRemaining}</span>
                                    </div>
                                    <Progress value={escrowProgress} className="h-2" />
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </TooltipProvider>
                    )}
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="disputes">
            <DisputeManagement showAll />
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
};

export default Payments;
