import { useState, useEffect } from 'react';
import { apiClient, getApiErrorMessage, unwrapData } from '@/api/client';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  ShieldCheck,
  ShieldX,
  Clock,
  Eye,
  Search,
  CheckCircle2,
  XCircle,
  FileText,
  User,
  Loader2,
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { useToast } from '@/hooks/use-toast';
import { VerifiedBadge } from '@/components/workers/VerifiedBadge';

interface Verification {
  id: string;
  worker_id: string;
  id_type: string | null;
  id_document_url: string | null;
  id_selfie_url: string | null;
  id_status: string;
  background_check_status: string;
  verification_status: string;
  id_rejection_reason: string | null;
  background_check_notes: string | null;
  consent_given: boolean;
  created_at: string;
  updated_at: string;
}

interface Profile {
  first_name: string;
  last_name: string;
  email: string;
}

const AdminVerifications = () => {
  const [verifications, setVerifications] = useState<(Verification & { profile?: Profile })[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedVerification, setSelectedVerification] = useState<(Verification & { profile?: Profile }) | null>(null);
  const [reviewDialogOpen, setReviewDialogOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');
  const [processing, setProcessing] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    fetchVerifications();
  }, [statusFilter]);

  const fetchVerifications = async () => {
    setLoading(true);
    try {
      const data = unwrapData<Array<Verification & { worker?: { profile?: Profile }; profile?: Profile }>>(
        await apiClient.get('/admin/verifications')
      ) || [];

      const mapped = data
        .map((v) => ({
          ...v,
          profile: v.profile || v.worker?.profile,
        }))
        .filter((v) => statusFilter === 'all' || v.verification_status === statusFilter);

      setVerifications(mapped);
    } catch (error) {
      console.error('Error fetching verifications:', error);
    } finally {
      setLoading(false);
    }
  };

  const updateVerification = async (
    id: string,
    updates: Partial<{
      verification_status: string;
      id_status: string;
      background_check_status: string;
      id_rejection_reason: string;
      verified_at: string;
    }>
  ) => {
    setProcessing(true);
    try {
      unwrapData(
        await apiClient.put(`/admin/verifications/${id}`, {
          verification_status: updates.verification_status,
          id_status: updates.id_status,
          id_rejection_reason: updates.id_rejection_reason,
          background_check_status: updates.background_check_status,
        })
      );

      await fetchVerifications();
      setReviewDialogOpen(false);
      setRejectionReason('');
      toast({
        title: 'Verification Updated',
        description: 'The worker verification status has been updated.',
      });
    } catch (error) {
      console.error('Error updating verification:', error);
      toast({
        title: 'Error',
        description: getApiErrorMessage(error) || 'Failed to update verification.',
        variant: 'destructive',
      });
    } finally {
      setProcessing(false);
    }
  };

  const approveVerification = () => {
    if (!selectedVerification) return;
    updateVerification(selectedVerification.id, {
      verification_status: 'verified',
      id_status: 'approved',
      background_check_status: 'passed',
      verified_at: new Date().toISOString(),
    });
  };

  const rejectVerification = () => {
    if (!selectedVerification || !rejectionReason) {
      toast({
        title: 'Rejection reason required',
        description: 'Please provide a reason for rejection.',
        variant: 'destructive',
      });
      return;
    }
    updateVerification(selectedVerification.id, {
      verification_status: 'rejected',
      id_status: 'rejected',
      id_rejection_reason: rejectionReason,
    });
  };

  const getDocumentUrl = (path: string | null) => {
    if (!path) return null;
    if (path.startsWith('http://') || path.startsWith('https://') || path.startsWith('/')) {
      return path;
    }
    return `/storage/${path}`;
  };

  const filteredVerifications = verifications.filter((v) => {
    if (!searchQuery) return true;
    const searchLower = searchQuery.toLowerCase();
    return (
      v.profile?.first_name?.toLowerCase().includes(searchLower) ||
      v.profile?.last_name?.toLowerCase().includes(searchLower) ||
      v.profile?.email?.toLowerCase().includes(searchLower)
    );
  });

  const stats = {
    pending: verifications.filter((v) => v.verification_status === 'pending').length,
    verified: verifications.filter((v) => v.verification_status === 'verified').length,
    rejected: verifications.filter((v) => v.verification_status === 'rejected').length,
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Worker Verifications</h1>
          <p className="text-muted-foreground">
            Review and manage worker verification requests
          </p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Requests</p>
                  <p className="text-2xl font-bold">{verifications.length}</p>
                </div>
                <FileText className="h-8 w-8 text-muted-foreground" />
              </div>
            </CardContent>
          </Card>

          <Card className={stats.pending > 0 ? 'border-yellow-500/50' : ''}>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Pending Review</p>
                  <p className="text-2xl font-bold text-yellow-500">{stats.pending}</p>
                </div>
                <Clock className="h-8 w-8 text-yellow-500" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Verified</p>
                  <p className="text-2xl font-bold text-green-500">{stats.verified}</p>
                </div>
                <ShieldCheck className="h-8 w-8 text-green-500" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Rejected</p>
                  <p className="text-2xl font-bold text-destructive">{stats.rejected}</p>
                </div>
                <ShieldX className="h-8 w-8 text-destructive" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <Card>
          <CardContent className="pt-6">
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search by name or email..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="verified">Verified</SelectItem>
                  <SelectItem value="rejected">Rejected</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Verifications Table */}
        <Card>
          <CardHeader>
            <CardTitle>Verification Requests</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
            ) : filteredVerifications.length === 0 ? (
              <p className="text-center text-muted-foreground py-12">
                No verification requests found
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Worker</TableHead>
                    <TableHead>ID Type</TableHead>
                    <TableHead>ID Status</TableHead>
                    <TableHead>Background Check</TableHead>
                    <TableHead>Overall Status</TableHead>
                    <TableHead>Submitted</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredVerifications.map((v) => (
                    <TableRow key={v.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center">
                            <User className="h-4 w-4" />
                          </div>
                          <div>
                            <p className="font-medium">
                              {v.profile?.first_name} {v.profile?.last_name}
                            </p>
                            <p className="text-sm text-muted-foreground">
                              {v.profile?.email}
                            </p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className="capitalize">
                          {v.id_type?.replace('_', ' ') || '-'}
                        </span>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            v.id_status === 'approved'
                              ? 'default'
                              : v.id_status === 'rejected'
                              ? 'destructive'
                              : 'secondary'
                          }
                        >
                          {v.id_status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            v.background_check_status === 'passed'
                              ? 'default'
                              : v.background_check_status === 'failed'
                              ? 'destructive'
                              : 'secondary'
                          }
                        >
                          {v.background_check_status.replace('_', ' ')}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <VerifiedBadge status={v.verification_status} showLabel />
                      </TableCell>
                      <TableCell>
                        {formatDistanceToNow(new Date(v.created_at), {
                          addSuffix: true,
                        })}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setSelectedVerification(v);
                            setReviewDialogOpen(true);
                          }}
                        >
                          <Eye className="h-4 w-4 mr-1" />
                          Review
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        {/* Review Dialog */}
        <Dialog open={reviewDialogOpen} onOpenChange={setReviewDialogOpen}>
          <DialogContent className="max-w-3xl">
            <DialogHeader>
              <DialogTitle>Review Verification</DialogTitle>
            </DialogHeader>
            
            {selectedVerification && (
              <div className="space-y-6 mt-4">
                <div className="flex items-center justify-between p-4 bg-muted/50 rounded-lg">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center">
                      <User className="h-6 w-6" />
                    </div>
                    <div>
                      <p className="font-medium text-lg">
                        {selectedVerification.profile?.first_name}{' '}
                        {selectedVerification.profile?.last_name}
                      </p>
                      <p className="text-muted-foreground">
                        {selectedVerification.profile?.email}
                      </p>
                    </div>
                  </div>
                  <VerifiedBadge 
                    status={selectedVerification.verification_status} 
                    showLabel 
                    size="lg"
                  />
                </div>

                {/* Documents */}
                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <h4 className="font-medium mb-2">ID Document</h4>
                    {selectedVerification.id_document_url ? (
                      <div className="border rounded-lg overflow-hidden">
                        <img
                          src={getDocumentUrl(selectedVerification.id_document_url) || ''}
                          alt="ID Document"
                          className="w-full h-48 object-cover"
                        />
                        <div className="p-2 bg-muted/50">
                          <p className="text-sm capitalize">
                            {selectedVerification.id_type?.replace('_', ' ')}
                          </p>
                        </div>
                      </div>
                    ) : (
                      <div className="border rounded-lg p-8 text-center text-muted-foreground">
                        No document uploaded
                      </div>
                    )}
                  </div>

                  <div>
                    <h4 className="font-medium mb-2">Selfie</h4>
                    {selectedVerification.id_selfie_url ? (
                      <div className="border rounded-lg overflow-hidden">
                        <img
                          src={getDocumentUrl(selectedVerification.id_selfie_url) || ''}
                          alt="Selfie"
                          className="w-full h-48 object-cover"
                        />
                      </div>
                    ) : (
                      <div className="border rounded-lg p-8 text-center text-muted-foreground">
                        No selfie uploaded
                      </div>
                    )}
                  </div>
                </div>

                {/* Status Details */}
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="p-4 border rounded-lg">
                    <h4 className="font-medium mb-2">ID Verification</h4>
                    <Badge variant={selectedVerification.id_status === 'approved' ? 'default' : 'secondary'}>
                      {selectedVerification.id_status}
                    </Badge>
                  </div>
                  <div className="p-4 border rounded-lg">
                    <h4 className="font-medium mb-2">Background Check</h4>
                    <Badge 
                      variant={
                        selectedVerification.background_check_status === 'passed' 
                          ? 'default' 
                          : 'secondary'
                      }
                    >
                      {selectedVerification.background_check_status.replace('_', ' ')}
                    </Badge>
                  </div>
                </div>

                {/* Rejection Reason */}
                {selectedVerification.verification_status === 'pending' && (
                  <div>
                    <h4 className="font-medium mb-2">Rejection Reason (if rejecting)</h4>
                    <Textarea
                      value={rejectionReason}
                      onChange={(e) => setRejectionReason(e.target.value)}
                      placeholder="Provide a reason for rejection..."
                      rows={3}
                    />
                  </div>
                )}

                {selectedVerification.id_rejection_reason && (
                  <div className="p-4 bg-destructive/10 border border-destructive/20 rounded-lg">
                    <h4 className="font-medium text-destructive mb-1">Previous Rejection Reason</h4>
                    <p className="text-sm">{selectedVerification.id_rejection_reason}</p>
                  </div>
                )}

                {/* Actions */}
                {selectedVerification.verification_status === 'pending' && (
                  <div className="flex gap-3 justify-end">
                    <Button
                      variant="destructive"
                      onClick={rejectVerification}
                      disabled={processing}
                    >
                      {processing ? (
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      ) : (
                        <XCircle className="h-4 w-4 mr-2" />
                      )}
                      Reject
                    </Button>
                    <Button onClick={approveVerification} disabled={processing}>
                      {processing ? (
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      ) : (
                        <CheckCircle2 className="h-4 w-4 mr-2" />
                      )}
                      Approve & Verify
                    </Button>
                  </div>
                )}
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
};

export default AdminVerifications;
