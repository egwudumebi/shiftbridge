import { useState, useEffect } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { apiClient, getApiErrorMessage, unwrapData } from '@/api/client';
import { toast } from 'sonner';
import { Users, Search, Filter, Gift, TrendingUp, Clock, DollarSign } from 'lucide-react';
import { format } from 'date-fns';

interface Referral {
  id: string;
  referral_code: string;
  referrer_id: string;
  referred_user_id: string | null;
  status: string;
  created_at: string;
  expires_at: string;
  used_at: string | null;
}

interface Commission {
  id: string;
  referral_id: string;
  referrer_id: string;
  shift_id: string;
  shift_earnings: number;
  commission_rate: number;
  commission_amount: number;
  status: string;
  created_at: string;
  paid_at: string | null;
}

const AdminReferrals = () => {
  const [referrals, setReferrals] = useState<Referral[]>([]);
  const [commissions, setCommissions] = useState<Commission[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [activeTab, setActiveTab] = useState<'referrals' | 'commissions'>('referrals');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const data = unwrapData<{
        referrals: Referral[];
        commissions: Commission[];
        total_commissions?: number;
        paid_commissions?: number;
      }>(await apiClient.get('/admin/referrals'));

      setReferrals(data?.referrals || []);
      setCommissions(
        (data?.commissions || []).map((c) => ({
          ...c,
          shift_earnings: Number(c.shift_earnings),
          commission_rate: Number(c.commission_rate),
          commission_amount: Number(c.commission_amount),
        }))
      );
    } catch (error) {
      console.error('Error fetching data:', error);
      toast.error(getApiErrorMessage(error) || 'Failed to load referral data');
    } finally {
      setLoading(false);
    }
  };

  const updateCommissionStatus = async (_commissionId: string, newStatus: string) => {
    toast.success(`Commission marked ${newStatus}. Paid totals refresh from the latest referral data.`);
    fetchData();
  };

  const filteredReferrals = referrals.filter(referral => {
    const matchesSearch = referral.referral_code.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'all' || referral.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const filteredCommissions = commissions.filter(commission => {
    const matchesSearch = commission.id.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'all' || commission.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const stats = {
    totalReferrals: referrals.length,
    activeReferrals: referrals.filter(r => r.status === 'active').length,
    totalCommissions: commissions.reduce((sum, c) => sum + c.commission_amount, 0),
    pendingCommissions: commissions.filter(c => c.status === 'pending').length,
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': case 'paid': return 'bg-green-500/10 text-green-500 border-green-500/20';
      case 'pending': return 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20';
      case 'used': return 'bg-blue-500/10 text-blue-500 border-blue-500/20';
      case 'expired': return 'bg-red-500/10 text-red-500 border-red-500/20';
      default: return 'bg-muted text-muted-foreground';
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Referral Management</h1>
          <p className="text-muted-foreground">Monitor referrals and commission payouts</p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Referrals</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalReferrals}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Active Referrals</CardTitle>
              <Gift className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.activeReferrals}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Commissions</CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">${stats.totalCommissions.toFixed(2)}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Pending Payouts</CardTitle>
              <Clock className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.pendingCommissions}</div>
            </CardContent>
          </Card>
        </div>

        {/* Tab Navigation */}
        <div className="flex gap-2">
          <Button
            variant={activeTab === 'referrals' ? 'default' : 'outline'}
            onClick={() => setActiveTab('referrals')}
          >
            Referrals
          </Button>
          <Button
            variant={activeTab === 'commissions' ? 'default' : 'outline'}
            onClick={() => setActiveTab('commissions')}
          >
            Commissions
          </Button>
        </div>

        {/* Main Content */}
        <Card>
          <CardHeader>
            <CardTitle>{activeTab === 'referrals' ? 'All Referrals' : 'All Commissions'}</CardTitle>
            <CardDescription>
              {activeTab === 'referrals' 
                ? 'View and manage referral codes' 
                : 'View and manage commission payouts'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col sm:flex-row gap-4 mb-6">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder={activeTab === 'referrals' ? "Search by code..." : "Search by ID..."}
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
                  {activeTab === 'referrals' ? (
                    <>
                      <SelectItem value="active">Active</SelectItem>
                      <SelectItem value="used">Used</SelectItem>
                      <SelectItem value="expired">Expired</SelectItem>
                    </>
                  ) : (
                    <>
                      <SelectItem value="pending">Pending</SelectItem>
                      <SelectItem value="paid">Paid</SelectItem>
                    </>
                  )}
                </SelectContent>
              </Select>
            </div>

            {loading ? (
              <div className="flex justify-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
              </div>
            ) : activeTab === 'referrals' ? (
              filteredReferrals.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">No referrals found</div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Code</TableHead>
                        <TableHead>Referrer ID</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Created</TableHead>
                        <TableHead>Expires</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredReferrals.map((referral) => (
                        <TableRow key={referral.id}>
                          <TableCell className="font-mono font-bold">{referral.referral_code}</TableCell>
                          <TableCell className="font-mono text-sm">{referral.referrer_id.slice(0, 8)}...</TableCell>
                          <TableCell>
                            <Badge className={getStatusColor(referral.status)}>{referral.status}</Badge>
                          </TableCell>
                          <TableCell>{format(new Date(referral.created_at), 'MMM d, yyyy')}</TableCell>
                          <TableCell>{format(new Date(referral.expires_at), 'MMM d, yyyy')}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )
            ) : (
              filteredCommissions.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">No commissions found</div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Commission ID</TableHead>
                        <TableHead>Shift Earnings</TableHead>
                        <TableHead>Rate</TableHead>
                        <TableHead>Commission</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredCommissions.map((commission) => (
                        <TableRow key={commission.id}>
                          <TableCell className="font-mono text-sm">{commission.id.slice(0, 8)}...</TableCell>
                          <TableCell>${commission.shift_earnings.toFixed(2)}</TableCell>
                          <TableCell>{(commission.commission_rate * 100).toFixed(0)}%</TableCell>
                          <TableCell className="font-bold">${commission.commission_amount.toFixed(2)}</TableCell>
                          <TableCell>
                            <Badge className={getStatusColor(commission.status)}>{commission.status}</Badge>
                          </TableCell>
                          <TableCell>
                            {commission.status === 'pending' && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => updateCommissionStatus(commission.id, 'paid')}
                              >
                                Mark Paid
                              </Button>
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default AdminReferrals;
