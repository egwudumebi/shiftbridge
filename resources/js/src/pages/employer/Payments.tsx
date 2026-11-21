import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { 
  CreditCard, 
  DollarSign, 
  CheckCircle,
  Clock,
  ArrowUpRight,
  Users,
  AlertCircle,
  Scale,
  RefreshCw
} from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { apiClient, getApiErrorMessage, unwrapData } from '@/api/client';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { DisputeManagement } from '@/components/payments/DisputeManagement';

interface CompletedShift {
  id: string;
  title: string;
  shift_date: string;
  start_time: string;
  end_time: string;
  hourly_rate: number;
  worker_name: string;
  worker_id: string;
  payment_status: 'pending' | 'paid' | 'transferred' | 'failed';
  actual_hours_worked?: number;
  check_in_time?: string;
  check_out_time?: string;
}

const EmployerPayments = () => {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [completedShifts, setCompletedShifts] = useState<CompletedShift[]>([]);
  const [payments, setPayments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [processingShift, setProcessingShift] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      fetchData();
      
      // Handle success/cancel from Stripe checkout
      const success = searchParams.get('success');
      const canceled = searchParams.get('canceled');
      
      if (success === 'true') {
        const sessionId = searchParams.get('session_id');
        (async () => {
          try {
            if (sessionId) {
              await apiClient.post('/payments/confirm-checkout', { session_id: sessionId });
            }
            toast.success('Payment successful! The worker will receive their payout shortly.');
            await fetchData();
          } catch (error) {
            toast.error(getApiErrorMessage(error) || 'Payment may still be processing.');
            setTimeout(() => fetchData(), 2000);
          } finally {
            setSearchParams({});
          }
        })();
      } else if (canceled === 'true') {
        toast.info('Payment was canceled.');
        setSearchParams({});
      }
    }
  }, [user]);

  const fetchData = async () => {
    try {
      const data = unwrapData<{ completed_shifts: CompletedShift[]; payments: any[] }>(
        await apiClient.get('/employer/payments-board')
      );
      setCompletedShifts(data?.completed_shifts || []);
      setPayments(data?.payments || []);
    } catch (error) {
      console.error('Error fetching data:', error);
      toast.error(getApiErrorMessage(error) || 'Failed to load payment data');
    } finally {
      setLoading(false);
    }
  };

  // Calculate amount based on actual hours worked (from attendance) or scheduled time as fallback
  const calculateShiftAmount = (shift: CompletedShift) => {
    if (shift.actual_hours_worked !== undefined && shift.actual_hours_worked > 0) {
      return shift.hourly_rate * shift.actual_hours_worked;
    }
    // Fallback to scheduled time if no attendance record
    const startTime = new Date(`2000-01-01 ${shift.start_time}`);
    const endTime = new Date(`2000-01-01 ${shift.end_time}`);
    const hours = (endTime.getTime() - startTime.getTime()) / (1000 * 60 * 60);
    return shift.hourly_rate * hours;
  };

  // Format hours display
  const formatHoursDisplay = (shift: CompletedShift) => {
    if (shift.actual_hours_worked !== undefined && shift.actual_hours_worked > 0) {
      return `${shift.actual_hours_worked.toFixed(2)}h actual`;
    }
    const startTime = new Date(`2000-01-01 ${shift.start_time}`);
    const endTime = new Date(`2000-01-01 ${shift.end_time}`);
    const hours = (endTime.getTime() - startTime.getTime()) / (1000 * 60 * 60);
    return `${hours.toFixed(1)}h scheduled`;
  };

  const handlePayForShift = async (shift: CompletedShift) => {
    if (!shift.worker_id) {
      toast.error('No worker assigned to this shift');
      return;
    }

    setProcessingShift(shift.id);
    try {
      const data = unwrapData<{ url?: string | null }>(await apiClient.post('/payments/pay-shift', {
        shift_id: shift.id,
        worker_id: shift.worker_id,
      }));
      if (data?.url) {
        toast.success('Redirecting to Stripe Checkout...');
        window.location.href = data.url;
        return;
      }
      toast.success('Payment recorded for this shift.');
      await fetchData();
    } catch (error) {
      console.error('Error creating payment:', error);
      toast.error(getApiErrorMessage(error) || 'Failed to create payment session');
    } finally {
      setProcessingShift(null);
    }
  };

  const totalPaid = payments
    .filter(p => p.status === 'paid' || p.status === 'transferred')
    .reduce((sum, p) => sum + Number(p.amount), 0);

  const totalPending = completedShifts
    .filter(s => s.payment_status === 'pending')
    .reduce((sum, s) => sum + calculateShiftAmount(s), 0);

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="font-display text-2xl lg:text-3xl font-bold text-foreground">
            Payments
          </h1>
          <p className="text-muted-foreground mt-1">
            Pay workers for completed shifts
          </p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="border-border">
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-success/10 flex items-center justify-center">
                  <CheckCircle className="w-6 h-6 text-success" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Total Paid</p>
                  <p className="text-2xl font-display font-bold text-foreground">
                    ${totalPaid.toFixed(2)}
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
                  <p className="text-sm text-muted-foreground">Pending Payment</p>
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
                  <Users className="w-6 h-6 text-accent" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Completed Shifts</p>
                  <p className="text-2xl font-display font-bold text-foreground">
                    {completedShifts.length}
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

          <TabsContent value="payments" className="space-y-6">
            {/* Pending Payments */}
            <Card className="border-border">
              <CardHeader>
                <CardTitle className="font-display flex items-center gap-2">
                  <AlertCircle className="w-5 h-5 text-cta" />
                  Pending Payments
                </CardTitle>
                <CardDescription>
                  Pay workers for completed shifts based on actual time worked
                </CardDescription>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <p className="text-muted-foreground">Loading...</p>
                ) : completedShifts.filter(s => s.payment_status === 'pending').length === 0 ? (
                  <p className="text-muted-foreground text-center py-8">No pending payments</p>
                ) : (
                  <div className="space-y-3">
                    {completedShifts
                      .filter(s => s.payment_status === 'pending')
                      .map((shift) => (
                        <div
                          key={shift.id}
                          className="flex items-center justify-between p-4 rounded-xl bg-secondary/50"
                        >
                          <div className="flex items-center gap-4">
                            <div className="w-10 h-10 rounded-full bg-cta/10 flex items-center justify-center">
                              <Clock className="w-5 h-5 text-cta" />
                            </div>
                            <div>
                              <p className="font-medium text-foreground">{shift.title}</p>
                              <p className="text-sm text-muted-foreground">
                                {shift.shift_date} • {shift.worker_name}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-4">
                            <div className="text-right">
                              <p className="font-display font-bold text-foreground">
                                ${calculateShiftAmount(shift).toFixed(2)}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {formatHoursDisplay(shift)} @ ${shift.hourly_rate}/hr
                              </p>
                            </div>
                            <Button 
                              onClick={() => handlePayForShift(shift)}
                              disabled={processingShift === shift.id}
                            >
                              {processingShift === shift.id ? (
                                'Processing...'
                              ) : (
                                <>
                                  <CreditCard className="w-4 h-4 mr-2" />
                                  Pay Now
                                </>
                              )}
                            </Button>
                          </div>
                        </div>
                      ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Payment History */}
            <Card className="border-border">
              <CardHeader>
                <CardTitle className="font-display">Payment History</CardTitle>
              </CardHeader>
              <CardContent>
                {payments.length === 0 ? (
                  <p className="text-muted-foreground text-center py-8">No payment history</p>
                ) : (
                  <div className="space-y-3">
                    {payments.map((payment) => (
                      <div
                        key={payment.id}
                        className="flex items-center justify-between p-4 rounded-xl bg-secondary/50"
                      >
                        <div className="flex items-center gap-4">
                          <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                            payment.status === 'transferred' ? 'bg-success/10' : 'bg-accent/10'
                          }`}>
                            {payment.status === 'transferred' ? (
                              <ArrowUpRight className="w-5 h-5 text-success" />
                            ) : (
                              <CheckCircle className="w-5 h-5 text-accent" />
                            )}
                          </div>
                          <div>
                            <p className="font-medium text-foreground">
                              Shift Payment
                            </p>
                            <p className="text-sm text-muted-foreground">
                              {new Date(payment.created_at).toLocaleDateString()}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <div className="text-right">
                            <p className="font-display font-bold text-foreground">
                              ${Number(payment.amount).toFixed(2)}
                            </p>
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
                              {payment.status === 'transferred' ? 'Transferred to Worker' : 
                               payment.status === 'paid' ? 'Paid' : 'Pending'}
                            </Badge>
                          </div>
                          <Dialog>
                            <DialogTrigger asChild>
                              <Button variant="ghost" size="sm">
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
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="disputes">
            <DisputeManagement showAll />
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
};

export default EmployerPayments;