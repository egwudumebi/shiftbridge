import { useState, useEffect } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PayoutProcessor } from '@/components/admin/PayoutProcessor';
import { EscrowStatusBadge } from '@/components/payments/EscrowStatusBadge';
import { apiClient, getApiErrorMessage, unwrapData } from '@/api/client';
import { toast } from 'sonner';
import { DollarSign, Search, Filter, Download, CreditCard, TrendingUp, Clock, CheckCircle, Send, AlertCircle, Shield, Loader2 } from 'lucide-react';
import { format, formatDistanceToNow } from 'date-fns';

interface Payment {
  id: string;
  amount: number;
  platform_fee: number;
  worker_payout: number;
  status: string;
  escrow_status: string | null;
  escrow_amount: number | null;
  escrow_held_at: string | null;
  release_eligible_at: string | null;
  auto_payout_eligible: boolean | null;
  estimated_hours: number | null;
  actual_hours: number | null;
  created_at: string;
  paid_at: string | null;
  payout_at: string | null;
  employer_id: string;
  worker_id: string;
  shift_id: string;
  stripe_transfer_id: string | null;
}

const AdminPayments = () => {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedPayment, setSelectedPayment] = useState<Payment | null>(null);
  const [showPayoutDialog, setShowPayoutDialog] = useState(false);
  const [releasingEscrow, setReleasingEscrow] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState('all');
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    fetchPayments();
  }, []);

  const fetchPayments = async () => {
    try {
      const data = unwrapData<Payment[]>(await apiClient.get('/payments')) || [];
      setPayments(
        data.map((p) => ({
          ...p,
          amount: Number(p.amount),
          platform_fee: Number(p.platform_fee),
          worker_payout: Number(p.worker_payout),
          escrow_amount: p.escrow_amount != null ? Number(p.escrow_amount) : null,
        }))
      );
    } catch (error) {
      console.error('Error fetching payments:', error);
      toast.error(getApiErrorMessage(error) || 'Failed to load payments');
    } finally {
      setLoading(false);
    }
  };

  const filteredPayments = payments.filter(payment => {
    const matchesSearch = payment.id.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'all' || payment.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  // Filter for escrow tab - moved up before export function
  const escrowPayments = payments.filter(p => p.escrow_status && p.escrow_status !== 'none');

  const exportPaymentsReport = () => {
    setExporting(true);
    try {
      const dataToExport = activeTab === 'escrow' ? escrowPayments : filteredPayments;
      
      const headers = [
        'Payment ID',
        'Amount',
        'Platform Fee',
        'Worker Payout',
        'Status',
        'Escrow Status',
        'Escrow Amount',
        'Created At',
        'Paid At',
        'Employer ID',
        'Worker ID',
        'Shift ID',
        'Stripe Transfer ID'
      ];
      
      const rows = dataToExport.map(payment => [
        payment.id,
        payment.amount.toFixed(2),
        payment.platform_fee.toFixed(2),
        payment.worker_payout.toFixed(2),
        payment.status,
        payment.escrow_status || 'none',
        payment.escrow_amount?.toFixed(2) || '0.00',
        format(new Date(payment.created_at), 'yyyy-MM-dd HH:mm:ss'),
        payment.paid_at ? format(new Date(payment.paid_at), 'yyyy-MM-dd HH:mm:ss') : '',
        payment.employer_id,
        payment.worker_id,
        payment.shift_id,
        payment.stripe_transfer_id || ''
      ]);
      
      const csvContent = [
        headers.join(','),
        ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
      ].join('\n');
      
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', `payments_report_${activeTab}_${format(new Date(), 'yyyy-MM-dd')}.csv`);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      
      toast.success(`Exported ${dataToExport.length} payments to CSV`);
    } catch (error) {
      console.error('Error exporting report:', error);
      toast.error('Failed to export report');
    } finally {
      setExporting(false);
    }
  };

  const updatePaymentStatus = async (paymentId: string) => {
    try {
      unwrapData(await apiClient.post(`/payments/${paymentId}/release`));
      toast.success('Payment released successfully');
      fetchPayments();
    } catch (error) {
      console.error('Error updating payment:', error);
      toast.error(getApiErrorMessage(error) || 'Failed to update payment status');
    }
  };

  const stats = {
    totalPayments: payments.length,
    totalAmount: payments.reduce((sum, p) => sum + p.amount, 0),
    totalFees: payments.reduce((sum, p) => sum + p.platform_fee, 0),
    pendingPayments: payments.filter(p => p.status === 'pending').length,
    paidPayments: payments.filter(p => p.status === 'paid').length,
    awaitingPayout: payments.filter(p => p.status === 'paid' && !p.stripe_transfer_id).length,
    escrowHeld: payments.filter(p => p.escrow_status === 'held').length,
    escrowReady: payments.filter(p => 
      p.escrow_status === 'held' && 
      p.release_eligible_at && 
      new Date(p.release_eligible_at) <= new Date()
    ).length,
  };

  const handleReleaseEscrow = async (paymentId: string, _force: boolean = false) => {
    setReleasingEscrow(paymentId);
    try {
      const data = unwrapData<{ transferId?: string; stripe_transfer_id?: string }>(
        await apiClient.post(`/payments/${paymentId}/release`)
      );
      const transferId = data?.transferId || data?.stripe_transfer_id;
      toast.success(
        transferId
          ? `Escrow released! Transfer ID: ${String(transferId).slice(0, 10)}...`
          : 'Escrow released successfully'
      );
      fetchPayments();
    } catch (error: any) {
      console.error('Error releasing escrow:', error);
      toast.error(getApiErrorMessage(error) || 'Failed to release escrow');
    } finally {
      setReleasingEscrow(null);
    }
  };

  const isReleaseEligible = (payment: Payment) => {
    if (payment.escrow_status !== 'held') return false;
    if (!payment.release_eligible_at) return false;
    return new Date(payment.release_eligible_at) <= new Date();
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'bg-green-500/10 text-green-500 border-green-500/20';
      case 'pending': return 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20';
      case 'processing': return 'bg-blue-500/10 text-blue-500 border-blue-500/20';
      case 'failed': return 'bg-red-500/10 text-red-500 border-red-500/20';
      default: return 'bg-muted text-muted-foreground';
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold">Payment Management</h1>
            <p className="text-muted-foreground">Monitor and manage all platform payments</p>
          </div>
          <Button 
            variant="outline" 
            className="gap-2"
            onClick={exportPaymentsReport}
            disabled={exporting}
          >
            {exporting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Download className="h-4 w-4" />
            )}
            {exporting ? 'Exporting...' : 'Export Report'}
          </Button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Payments</CardTitle>
              <CreditCard className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalPayments}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Volume</CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">${stats.totalAmount.toFixed(2)}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Platform Fees</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">${stats.totalFees.toFixed(2)}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Pending</CardTitle>
              <Clock className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.pendingPayments}</div>
            </CardContent>
          </Card>
          <Card className={stats.awaitingPayout > 0 ? 'border-yellow-500' : ''}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Awaiting Payout</CardTitle>
              <Send className="h-4 w-4 text-yellow-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.awaitingPayout}</div>
              {stats.awaitingPayout > 0 && (
                <p className="text-xs text-yellow-600 mt-1">Ready to process</p>
              )}
            </CardContent>
          </Card>
          <Card className={stats.escrowReady > 0 ? 'border-blue-500' : ''}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Escrow Held</CardTitle>
              <Shield className="h-4 w-4 text-blue-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.escrowHeld}</div>
              {stats.escrowReady > 0 && (
                <p className="text-xs text-blue-500 mt-1">{stats.escrowReady} ready to release</p>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Tabs for All Payments and Escrow Management */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList>
            <TabsTrigger value="all">All Payments</TabsTrigger>
            <TabsTrigger value="escrow" className="gap-2">
              <Shield className="h-4 w-4" />
              Escrow Management
              {stats.escrowReady > 0 && (
                <Badge className="ml-1 bg-blue-500">{stats.escrowReady}</Badge>
              )}
            </TabsTrigger>
          </TabsList>

          {/* All Payments Tab */}
          <TabsContent value="all">
            <Card>
              <CardHeader>
                <CardTitle>All Payments</CardTitle>
                <CardDescription>View and manage payment transactions</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex flex-col sm:flex-row gap-4 mb-6">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Search by payment ID..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                  <Select value={statusFilter} onValueChange={setStatusFilter}>
                    <SelectTrigger className="w-full sm:w-[180px]">
                      <Filter className="h-4 w-4 mr-2" />
                      <SelectValue placeholder="Filter by status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Status</SelectItem>
                      <SelectItem value="pending">Pending</SelectItem>
                      <SelectItem value="paid">Paid</SelectItem>
                      <SelectItem value="transferred">Transferred</SelectItem>
                      <SelectItem value="failed">Failed</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {loading ? (
                  <div className="flex justify-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                  </div>
                ) : filteredPayments.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    No payments found
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Payment ID</TableHead>
                          <TableHead>Amount</TableHead>
                          <TableHead>Platform Fee</TableHead>
                          <TableHead>Worker Payout</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead>Escrow</TableHead>
                          <TableHead>Date</TableHead>
                          <TableHead>Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {filteredPayments.map((payment) => (
                          <TableRow key={payment.id}>
                            <TableCell className="font-mono text-sm">
                              {payment.id.slice(0, 8)}...
                            </TableCell>
                            <TableCell>${payment.amount.toFixed(2)}</TableCell>
                            <TableCell>${payment.platform_fee.toFixed(2)}</TableCell>
                            <TableCell>${payment.worker_payout.toFixed(2)}</TableCell>
                            <TableCell>
                              <Badge className={getStatusColor(payment.status)}>
                                {payment.status}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <EscrowStatusBadge status={payment.escrow_status} size="sm" />
                            </TableCell>
                            <TableCell>
                              {format(new Date(payment.created_at), 'MMM d, yyyy')}
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center gap-2">
                                {payment.status === 'pending' && !payment.escrow_status && (
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => updatePaymentStatus(payment.id)}
                                    className="gap-1"
                                  >
                                    <CheckCircle className="h-3 w-3" />
                                    Complete
                                  </Button>
                                )}
                                {payment.status === 'paid' && !payment.stripe_transfer_id && payment.escrow_status !== 'held' && (
                                  <Button
                                    size="sm"
                                    variant="default"
                                    onClick={() => {
                                      setSelectedPayment(payment);
                                      setShowPayoutDialog(true);
                                    }}
                                    className="gap-1 bg-success hover:bg-success/90"
                                  >
                                    <Send className="h-3 w-3" />
                                    Process Payout
                                  </Button>
                                )}
                                {payment.stripe_transfer_id && (
                                  <Badge variant="outline" className="bg-success/10 text-success">
                                    <CheckCircle className="h-3 w-3 mr-1" />
                                    Transferred
                                  </Badge>
                                )}
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Escrow Management Tab */}
          <TabsContent value="escrow">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shield className="h-5 w-5 text-blue-500" />
                  Escrow Management
                </CardTitle>
                <CardDescription>
                  Manage payments held in escrow. Funds are released 24 hours after shift completion.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <div className="flex justify-center py-8">
                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                  </div>
                ) : escrowPayments.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <Shield className="h-12 w-12 mx-auto mb-3 opacity-50" />
                    <p>No escrow payments</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Payment ID</TableHead>
                          <TableHead>Escrow Amount</TableHead>
                          <TableHead>Worker Payout</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead>Held At</TableHead>
                          <TableHead>Release Eligible</TableHead>
                          <TableHead>Auto Eligible</TableHead>
                          <TableHead>Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {escrowPayments.map((payment) => (
                          <TableRow key={payment.id} className={isReleaseEligible(payment) ? 'bg-blue-500/5' : ''}>
                            <TableCell className="font-mono text-sm">
                              {payment.id.slice(0, 8)}...
                            </TableCell>
                            <TableCell>${(payment.escrow_amount || payment.amount).toFixed(2)}</TableCell>
                            <TableCell>${payment.worker_payout.toFixed(2)}</TableCell>
                            <TableCell>
                              <EscrowStatusBadge status={payment.escrow_status} />
                            </TableCell>
                            <TableCell>
                              {payment.escrow_held_at 
                                ? format(new Date(payment.escrow_held_at), 'MMM d, HH:mm')
                                : '-'
                              }
                            </TableCell>
                            <TableCell>
                              {payment.release_eligible_at ? (
                                <div className="text-sm">
                                  {new Date(payment.release_eligible_at) <= new Date() ? (
                                    <Badge className="bg-green-500/10 text-green-600">Ready</Badge>
                                  ) : (
                                    <span className="text-muted-foreground">
                                      {formatDistanceToNow(new Date(payment.release_eligible_at), { addSuffix: true })}
                                    </span>
                                  )}
                                </div>
                              ) : '-'}
                            </TableCell>
                            <TableCell>
                              {payment.auto_payout_eligible ? (
                                <Badge variant="outline" className="bg-green-500/10 text-green-600">Yes</Badge>
                              ) : (
                                <Badge variant="outline" className="text-muted-foreground">No</Badge>
                              )}
                            </TableCell>
                            <TableCell>
                              {payment.escrow_status === 'held' && (
                                <div className="flex items-center gap-2">
                                  {isReleaseEligible(payment) ? (
                                    <Button
                                      size="sm"
                                      onClick={() => handleReleaseEscrow(payment.id, false)}
                                      disabled={releasingEscrow === payment.id}
                                      className="gap-1 bg-blue-600 hover:bg-blue-700"
                                    >
                                      {releasingEscrow === payment.id ? (
                                        <Loader2 className="h-3 w-3 animate-spin" />
                                      ) : (
                                        <CheckCircle className="h-3 w-3" />
                                      )}
                                      Release
                                    </Button>
                                  ) : (
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      onClick={() => handleReleaseEscrow(payment.id, true)}
                                      disabled={releasingEscrow === payment.id}
                                      className="gap-1"
                                    >
                                      {releasingEscrow === payment.id ? (
                                        <Loader2 className="h-3 w-3 animate-spin" />
                                      ) : (
                                        <AlertCircle className="h-3 w-3" />
                                      )}
                                      Force Release
                                    </Button>
                                  )}
                                </div>
                              )}
                              {payment.escrow_status === 'released' && (
                                <Badge variant="outline" className="bg-success/10 text-success">
                                  <CheckCircle className="h-3 w-3 mr-1" />
                                  Released
                                </Badge>
                              )}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      {/* Payout Processor Dialog */}
      {selectedPayment && (
        <PayoutProcessor
          open={showPayoutDialog}
          onOpenChange={(open) => {
            setShowPayoutDialog(open);
            if (!open) setSelectedPayment(null);
          }}
          payment={selectedPayment}
          onPayoutComplete={() => {
            fetchPayments();
            setSelectedPayment(null);
            setShowPayoutDialog(false);
          }}
        />
      )}
    </DashboardLayout>
  );
};

export default AdminPayments;
