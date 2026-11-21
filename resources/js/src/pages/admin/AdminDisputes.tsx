import { useState, useEffect } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { apiClient, getApiErrorMessage, unwrapData } from "@/api/client";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { Scale, AlertTriangle, Clock, CheckCircle, XCircle, Search, Settings } from "lucide-react";
import { format } from "date-fns";
import { PaymentAuditLog } from "@/components/payments/PaymentAuditLog";
import { EscalationRulesManager } from "@/components/admin/EscalationRulesManager";

interface Dispute {
  id: string;
  payment_id: string;
  initiated_by: string;
  dispute_type: string;
  reason: string;
  status: string;
  resolution_notes: string | null;
  created_at: string;
  resolved_at: string | null;
  paymentAmount?: number;
  shiftTitle?: string;
  workerName?: string;
  employerName?: string;
}

const disputeTypes = [
  { value: 'underpayment', label: 'Underpayment' },
  { value: 'non_payment', label: 'Non-Payment' },
  { value: 'incorrect_hours', label: 'Incorrect Hours' },
  { value: 'quality_issue', label: 'Quality Issue' },
  { value: 'no_show', label: 'No Show' },
  { value: 'other', label: 'Other' },
];

const statusConfig: Record<string, { label: string; color: string; icon: React.ReactNode }> = {
  open: { label: 'Open', color: 'bg-yellow-500/20 text-yellow-700', icon: <AlertTriangle className="h-4 w-4" /> },
  under_review: { label: 'Under Review', color: 'bg-blue-500/20 text-blue-700', icon: <Clock className="h-4 w-4" /> },
  resolved_favor_worker: { label: 'Worker Favored', color: 'bg-green-500/20 text-green-700', icon: <CheckCircle className="h-4 w-4" /> },
  resolved_favor_employer: { label: 'Employer Favored', color: 'bg-green-500/20 text-green-700', icon: <CheckCircle className="h-4 w-4" /> },
  dismissed: { label: 'Dismissed', color: 'bg-muted text-muted-foreground', icon: <XCircle className="h-4 w-4" /> },
  escalated: { label: 'Escalated', color: 'bg-red-500/20 text-red-700', icon: <Scale className="h-4 w-4" /> },
};

export default function AdminDisputes() {
  const [disputes, setDisputes] = useState<Dispute[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [resolutionNotes, setResolutionNotes] = useState("");
  const [newStatus, setNewStatus] = useState("");

  useEffect(() => {
    fetchDisputes();
  }, []);

  const fetchDisputes = async () => {
    try {
      const data = unwrapData<Dispute[]>(await apiClient.get('/disputes')) || [];
      setDisputes(
        data.map((dispute) => ({
          ...dispute,
          paymentAmount: dispute.paymentAmount != null ? Number(dispute.paymentAmount) : undefined,
        }))
      );
    } catch (error) {
      console.error('Error fetching disputes:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateStatus = async (disputeId: string, status: string) => {
    try {
      unwrapData(
        await apiClient.put(`/disputes/${disputeId}`, {
          status,
          resolution_notes: resolutionNotes || null,
        })
      );
      toast.success('Dispute updated successfully');
      setResolutionNotes("");
      setNewStatus("");
      fetchDisputes();
    } catch (error: any) {
      toast.error(getApiErrorMessage(error) || 'Failed to update dispute');
    }
  };

  const filteredDisputes = disputes.filter(dispute => {
    const matchesSearch = 
      dispute.reason.toLowerCase().includes(searchQuery.toLowerCase()) ||
      dispute.shiftTitle?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      dispute.workerName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      dispute.employerName?.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesStatus = statusFilter === 'all' || dispute.status === statusFilter;
    
    return matchesSearch && matchesStatus;
  });

  const stats = {
    total: disputes.length,
    open: disputes.filter(d => d.status === 'open').length,
    underReview: disputes.filter(d => d.status === 'under_review').length,
    resolved: disputes.filter(d => d.status.startsWith('resolved')).length,
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold">Dispute Management</h1>
          <p className="text-muted-foreground">Review and resolve payment disputes</p>
        </div>

        <div className="grid gap-4 md:grid-cols-4">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Disputes</p>
                  <p className="text-2xl font-bold">{stats.total}</p>
                </div>
                <Scale className="h-8 w-8 text-muted-foreground" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Open</p>
                  <p className="text-2xl font-bold text-yellow-600">{stats.open}</p>
                </div>
                <AlertTriangle className="h-8 w-8 text-yellow-600" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Under Review</p>
                  <p className="text-2xl font-bold text-blue-600">{stats.underReview}</p>
                </div>
                <Clock className="h-8 w-8 text-blue-600" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Resolved</p>
                  <p className="text-2xl font-bold text-green-600">{stats.resolved}</p>
                </div>
                <CheckCircle className="h-8 w-8 text-green-600" />
              </div>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="disputes">
          <TabsList>
            <TabsTrigger value="disputes">Disputes</TabsTrigger>
            <TabsTrigger value="escalation">
              <Settings className="h-4 w-4 mr-1" />
              Escalation Rules
            </TabsTrigger>
            <TabsTrigger value="audit">Audit Trail</TabsTrigger>
          </TabsList>

          <TabsContent value="disputes" className="space-y-4">
            <div className="flex gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search disputes..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-48">
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="open">Open</SelectItem>
                  <SelectItem value="under_review">Under Review</SelectItem>
                  <SelectItem value="resolved_favor_worker">Worker Favored</SelectItem>
                  <SelectItem value="resolved_favor_employer">Employer Favored</SelectItem>
                  <SelectItem value="dismissed">Dismissed</SelectItem>
                  <SelectItem value="escalated">Escalated</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {loading ? (
              <div className="space-y-4">
                {[1, 2, 3].map(i => (
                  <Card key={i}>
                    <CardContent className="p-4">
                      <div className="animate-pulse space-y-3">
                        <div className="h-4 bg-muted rounded w-1/3"></div>
                        <div className="h-3 bg-muted rounded w-full"></div>
                        <div className="h-3 bg-muted rounded w-2/3"></div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : filteredDisputes.length === 0 ? (
              <Card>
                <CardContent className="p-8 text-center text-muted-foreground">
                  <Scale className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No disputes found</p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {filteredDisputes.map((dispute) => {
                  const status = statusConfig[dispute.status] || statusConfig.open;
                  return (
                    <Card key={dispute.id}>
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1 space-y-2">
                            <div className="flex items-center gap-2 flex-wrap">
                              <Badge variant="outline" className={status.color}>
                                {status.icon}
                                <span className="ml-1">{status.label}</span>
                              </Badge>
                              <Badge variant="secondary">
                                {disputeTypes.find(t => t.value === dispute.dispute_type)?.label}
                              </Badge>
                              {dispute.shiftTitle && (
                                <span className="text-sm font-medium">
                                  {dispute.shiftTitle}
                                </span>
                              )}
                            </div>
                            
                            <p className="text-sm">{dispute.reason}</p>
                            
                            <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
                              <span>Filed: {format(new Date(dispute.created_at), 'MMM d, yyyy h:mm a')}</span>
                              {dispute.paymentAmount && (
                                <span>Amount: ${dispute.paymentAmount.toFixed(2)}</span>
                              )}
                              {dispute.workerName && (
                                <span>Worker: {dispute.workerName}</span>
                              )}
                              {dispute.employerName && (
                                <span>Employer: {dispute.employerName}</span>
                              )}
                            </div>

                            {dispute.resolution_notes && (
                              <div className="mt-2 p-2 bg-muted/50 rounded text-sm">
                                <strong>Resolution:</strong> {dispute.resolution_notes}
                              </div>
                            )}
                          </div>

                          {!dispute.status.startsWith('resolved') && dispute.status !== 'dismissed' && (
                            <Dialog>
                              <DialogTrigger asChild>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => setNewStatus(dispute.status)}
                                >
                                  Manage
                                </Button>
                              </DialogTrigger>
                              <DialogContent>
                                <DialogHeader>
                                  <DialogTitle>Manage Dispute</DialogTitle>
                                </DialogHeader>
                                <div className="space-y-4 pt-4">
                                  <div className="p-3 bg-muted/50 rounded space-y-1 text-sm">
                                    <p><strong>Type:</strong> {disputeTypes.find(t => t.value === dispute.dispute_type)?.label}</p>
                                    <p><strong>Reason:</strong> {dispute.reason}</p>
                                    <p><strong>Amount:</strong> ${dispute.paymentAmount?.toFixed(2)}</p>
                                  </div>
                                  
                                  <div className="space-y-2">
                                    <Label>Update Status</Label>
                                    <Select value={newStatus} onValueChange={setNewStatus}>
                                      <SelectTrigger>
                                        <SelectValue />
                                      </SelectTrigger>
                                      <SelectContent>
                                        <SelectItem value="under_review">Under Review</SelectItem>
                                        <SelectItem value="resolved_favor_worker">Resolve in Worker's Favor</SelectItem>
                                        <SelectItem value="resolved_favor_employer">Resolve in Employer's Favor</SelectItem>
                                        <SelectItem value="dismissed">Dismiss</SelectItem>
                                        <SelectItem value="escalated">Escalate</SelectItem>
                                      </SelectContent>
                                    </Select>
                                  </div>
                                  
                                  <div className="space-y-2">
                                    <Label>Resolution Notes</Label>
                                    <Textarea
                                      placeholder="Add notes about the resolution..."
                                      value={resolutionNotes}
                                      onChange={(e) => setResolutionNotes(e.target.value)}
                                      rows={3}
                                    />
                                  </div>
                                  
                                  <Button
                                    onClick={() => handleUpdateStatus(dispute.id, newStatus)}
                                    className="w-full"
                                  >
                                    Update Dispute
                                  </Button>
                                </div>
                              </DialogContent>
                            </Dialog>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </TabsContent>

          <TabsContent value="escalation">
            <EscalationRulesManager />
          </TabsContent>

          <TabsContent value="audit">
            <PaymentAuditLog showAll maxHeight="600px" />
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
}
