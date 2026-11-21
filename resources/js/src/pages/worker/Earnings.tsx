import { useState, useEffect } from 'react';
import { DollarSign, TrendingUp, Calendar, Clock, Briefcase, ArrowUpRight, Users, CheckCircle, Shield, AlertTriangle } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/contexts/AuthContext';
import { apiClient, unwrapData } from '@/api/client';
import { EscrowStatusBadge } from '@/components/payments/EscrowStatusBadge';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Progress } from '@/components/ui/progress';

interface ShiftPayment {
  id: string;
  shift_id: string;
  worker_payout: number;
  status: string;
  escrow_status: string | null;
  release_eligible_at: string | null;
  escrow_held_at: string | null;
  created_at: string;
  shift_title: string;
  shift_date: string;
}

interface Commission {
  id: string;
  shift_earnings: number;
  commission_amount: number;
  commission_rate: number;
  status: string;
  created_at: string;
  paid_at: string | null;
}

const Earnings = () => {
  const { user } = useAuth();
  const [payments, setPayments] = useState<ShiftPayment[]>([]);
  const [commissions, setCommissions] = useState<Commission[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      fetchEarningsData();
    }
  }, [user]);

  const fetchEarningsData = async () => {
    try {
      const paymentsData = unwrapData<any[]>(await apiClient.get('/payments')) || [];
      const mappedPayments: ShiftPayment[] = paymentsData.map((p: any) => ({
        id: p.id,
        shift_id: p.shift_id,
        worker_payout: p.worker_payout || 0,
        status: p.status,
        escrow_status: p.escrow_status,
        release_eligible_at: p.release_eligible_at,
        escrow_held_at: p.escrow_held_at,
        created_at: p.created_at,
        shift_title: p.shift?.title || 'Shift Payment',
        shift_date: p.shift?.shift_date || '',
      }));
      setPayments(mappedPayments);

      const referralData = unwrapData<{ commissions?: Commission[] }>(await apiClient.get('/referrals'));
      setCommissions(referralData?.commissions || []);
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  // Shift earnings calculations
  const totalShiftEarnings = payments
    .filter(p => p.status === 'transferred' || p.status === 'paid')
    .reduce((sum, p) => sum + Number(p.worker_payout), 0);
  
  const pendingShiftEarnings = payments
    .filter(p => p.status === 'pending')
    .reduce((sum, p) => sum + Number(p.worker_payout), 0);

  // Escrow amounts
  const inEscrowAmount = payments
    .filter(p => p.escrow_status === 'held')
    .reduce((sum, p) => sum + Number(p.worker_payout), 0);

  const escrowPaymentsCount = payments.filter(p => p.escrow_status === 'held').length;

  // Commission calculations
  const totalCommissions = commissions.reduce((sum, c) => sum + Number(c.commission_amount), 0);
  const pendingCommissions = commissions
    .filter(c => c.status === 'pending')
    .reduce((sum, c) => sum + Number(c.commission_amount), 0);

  // Total earnings
  const totalEarnings = totalShiftEarnings + totalCommissions;
  const totalPending = pendingShiftEarnings + pendingCommissions;

  // Calculate this month's earnings
  const thisMonth = new Date();
  thisMonth.setDate(1);
  const thisMonthShiftEarnings = payments
    .filter(p => new Date(p.created_at) >= thisMonth && (p.status === 'transferred' || p.status === 'paid'))
    .reduce((sum, p) => sum + Number(p.worker_payout), 0);
  const thisMonthCommissions = commissions
    .filter(c => new Date(c.created_at) >= thisMonth)
    .reduce((sum, c) => sum + Number(c.commission_amount), 0);
  const thisMonthEarnings = thisMonthShiftEarnings + thisMonthCommissions;

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="font-display text-2xl lg:text-3xl font-bold text-foreground">
            Earnings Dashboard
          </h1>
          <p className="text-muted-foreground mt-1">
            Track your shift payments and referral commissions
          </p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          <Card className="border-border">
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-success/10 flex items-center justify-center">
                  <DollarSign className="w-6 h-6 text-success" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Total Earnings</p>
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
                  {escrowPaymentsCount > 0 && (
                    <p className="text-xs text-blue-600">{escrowPaymentsCount} payment{escrowPaymentsCount > 1 ? 's' : ''} held</p>
                  )}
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
                    ${totalPending.toFixed(2)}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border">
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-accent/10 flex items-center justify-center">
                  <TrendingUp className="w-6 h-6 text-accent" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">This Month</p>
                  <p className="text-2xl font-display font-bold text-foreground">
                    ${thisMonthEarnings.toFixed(2)}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border">
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
                  <Briefcase className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Shift Earnings</p>
                  <p className="text-2xl font-display font-bold text-foreground">
                    ${totalShiftEarnings.toFixed(2)}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Earnings Breakdown */}
        <Card className="border-border">
          <CardHeader>
            <CardTitle className="font-display">Earnings History</CardTitle>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="shifts">
              <TabsList className="mb-4">
                <TabsTrigger value="shifts">Shift Payments</TabsTrigger>
                <TabsTrigger value="commissions">Referral Commissions</TabsTrigger>
              </TabsList>

              <TabsContent value="shifts">
                <PaymentsList payments={payments} loading={loading} />
              </TabsContent>

              <TabsContent value="commissions">
                <CommissionList commissions={commissions} loading={loading} />
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        {/* Earnings Info */}
        <Card className="border-border bg-accent/5">
          <CardContent className="pt-6">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-accent/10 flex items-center justify-center flex-shrink-0">
                <Users className="w-6 h-6 text-accent" />
              </div>
              <div>
                <h3 className="font-semibold text-foreground mb-1">
                  Increase Your Earnings
                </h3>
                <p className="text-sm text-muted-foreground">
                  Complete more shifts and refer workers to earn additional commission. 
                  Referral commissions earn you 10% on all their shifts for 180 days!
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

// Helper to calculate escrow release progress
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

const PaymentsList = ({ payments, loading }: { payments: ShiftPayment[]; loading: boolean }) => {
  if (loading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-20 bg-secondary/50 rounded-xl animate-pulse" />
        ))}
      </div>
    );
  }

  if (payments.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        <Briefcase className="w-12 h-12 mx-auto mb-3 opacity-50" />
        <p>No shift payments yet. Complete shifts to start earning!</p>
      </div>
    );
  }

  return (
    <TooltipProvider>
      <div className="space-y-3">
        {payments.map((payment) => {
          const escrowProgress = getEscrowProgress(payment.escrow_held_at, payment.release_eligible_at);
          const timeRemaining = getTimeRemaining(payment.release_eligible_at);
          const isInEscrow = payment.escrow_status === 'held';
          
          return (
            <div
              key={payment.id}
              className="p-4 rounded-xl bg-secondary/50"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                    payment.status === 'transferred' ? 'bg-success/10' : 
                    isInEscrow ? 'bg-blue-500/10' :
                    payment.status === 'paid' ? 'bg-accent/10' : 'bg-cta/10'
                  }`}>
                    {payment.status === 'transferred' ? (
                      <CheckCircle className="w-5 h-5 text-success" />
                    ) : isInEscrow ? (
                      <Shield className="w-5 h-5 text-blue-600" />
                    ) : (
                      <Clock className="w-5 h-5 text-cta" />
                    )}
                  </div>
                  <div>
                    <p className="font-medium text-foreground">
                      {payment.shift_title}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {payment.shift_date ? new Date(payment.shift_date).toLocaleDateString() : 
                        new Date(payment.created_at).toLocaleDateString()}
                    </p>
                  </div>
                </div>
                <div className="text-right flex flex-col items-end gap-1">
                  <p className="font-display font-bold text-success">
                    +${Number(payment.worker_payout).toFixed(2)}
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
                      className={
                        payment.status === 'transferred' 
                          ? 'bg-success/10 text-success' 
                          : payment.status === 'paid'
                          ? 'bg-accent/10 text-accent'
                          : 'bg-cta/10 text-cta'
                      }
                    >
                      {payment.status === 'transferred' ? 'Received' : 
                       payment.status === 'paid' ? 'Processing' : 'Pending'}
                    </Badge>
                  )}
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
  );
};

const CommissionList = ({ commissions, loading }: { commissions: Commission[]; loading: boolean }) => {
  if (loading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-20 bg-secondary/50 rounded-xl animate-pulse" />
        ))}
      </div>
    );
  }

  if (commissions.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        <Users className="w-12 h-12 mx-auto mb-3 opacity-50" />
        <p>No commissions yet. Refer workers to start earning!</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {commissions.map((commission) => (
        <div
          key={commission.id}
          className="flex items-center justify-between p-4 rounded-xl bg-secondary/50"
        >
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
              commission.status === 'paid' ? 'bg-success/10' : 'bg-cta/10'
            }`}>
              <Users className={`w-5 h-5 ${
                commission.status === 'paid' ? 'text-success' : 'text-cta'
              }`} />
            </div>
            <div>
              <p className="font-medium text-foreground">
                Referral Commission
              </p>
              <p className="text-sm text-muted-foreground">
                Shift earnings: ${Number(commission.shift_earnings).toFixed(2)} × {(commission.commission_rate * 100).toFixed(0)}%
              </p>
            </div>
          </div>
          <div className="text-right">
            <p className="font-display font-bold text-success">
              +${Number(commission.commission_amount).toFixed(2)}
            </p>
            <Badge 
              variant="secondary"
              className={
                commission.status === 'paid' 
                  ? 'bg-success/10 text-success' 
                  : 'bg-cta/10 text-cta'
              }
            >
              {commission.status === 'paid' ? 'Paid' : 'Pending'}
            </Badge>
          </div>
        </div>
      ))}
    </div>
  );
};

export default Earnings;