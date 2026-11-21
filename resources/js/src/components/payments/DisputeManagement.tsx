import { useState, useEffect, useRef } from "react";
import { apiClient, getApiErrorMessage, unwrapData } from "@/api/client";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { AlertTriangle, MessageSquare, Clock, CheckCircle, XCircle, Scale, Upload, X, FileText, Image } from "lucide-react";
import { format } from "date-fns";

interface Dispute {
  id: string;
  payment_id: string;
  initiated_by: string;
  dispute_type: string;
  reason: string;
  status: string;
  resolution_notes: string | null;
  evidence_urls: string[];
  created_at: string;
  resolved_at: string | null;
  paymentAmount?: number;
  shiftTitle?: string;
}

interface DisputeManagementProps {
  paymentId?: string;
  showAll?: boolean;
  isAdmin?: boolean;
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
  resolved_favor_worker: { label: 'Resolved (Worker)', color: 'bg-green-500/20 text-green-700', icon: <CheckCircle className="h-4 w-4" /> },
  resolved_favor_employer: { label: 'Resolved (Employer)', color: 'bg-green-500/20 text-green-700', icon: <CheckCircle className="h-4 w-4" /> },
  dismissed: { label: 'Dismissed', color: 'bg-muted text-muted-foreground', icon: <XCircle className="h-4 w-4" /> },
  escalated: { label: 'Escalated', color: 'bg-red-500/20 text-red-700', icon: <Scale className="h-4 w-4" /> },
};

export function DisputeManagement({ paymentId, showAll = false, isAdmin = false }: DisputeManagementProps) {
  const { user } = useAuth();
  const [disputes, setDisputes] = useState<Dispute[]>([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [newDispute, setNewDispute] = useState({ type: '', reason: '' });
  const [submitting, setSubmitting] = useState(false);
  const [selectedDispute, setSelectedDispute] = useState<Dispute | null>(null);
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [newStatus, setNewStatus] = useState('');
  const [uploadedFiles, setUploadedFiles] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetchDisputes();
  }, [paymentId, showAll]);

  const fetchDisputes = async () => {
    try {
      const params = paymentId ? { payment_id: paymentId } : {};
      const data = unwrapData<Dispute[]>(await apiClient.get('/disputes', { params })) || [];
      setDisputes(data);
    } catch (error) {
      console.error('Error fetching disputes:', error);
    } finally {
      setLoading(false);
    }
  };

  const uploadEvidence = async (): Promise<string[]> => {
    const urls: string[] = [];
    for (const file of uploadedFiles) {
      const formData = new FormData();
      formData.append('file', file);
      try {
        const data = unwrapData<{ url: string }>(await apiClient.post('/disputes/evidence', formData));
        if (data?.url) urls.push(data.url);
      } catch (error) {
        console.error('Upload error:', error);
      }
    }
    return urls;
  };

  const handleCreateDispute = async () => {
    if (!paymentId || !newDispute.type || !newDispute.reason) {
      toast.error('Please fill all required fields');
      return;
    }

    setSubmitting(true);
    try {
      setUploading(true);
      const evidenceUrls = await uploadEvidence();
      setUploading(false);

      await apiClient.post('/disputes', {
        payment_id: paymentId,
        dispute_type: newDispute.type,
        reason: newDispute.reason,
        evidence_urls: evidenceUrls,
      });

      toast.success('Dispute submitted successfully');
      setCreateOpen(false);
      setNewDispute({ type: '', reason: '' });
      setUploadedFiles([]);
      fetchDisputes();
    } catch (error: any) {
      toast.error(getApiErrorMessage(error) || error.message || 'Failed to create dispute');
    } finally {
      setSubmitting(false);
      setUploading(false);
    }
  };

  const handleUpdateStatus = async (disputeId: string, status: string) => {
    try {
      await apiClient.put(`/disputes/${disputeId}`, {
        status,
        resolution_notes: resolutionNotes || null,
      });
      toast.success('Dispute updated successfully');
      setSelectedDispute(null);
      setResolutionNotes('');
      setNewStatus('');
      fetchDisputes();
    } catch (error: any) {
      toast.error(getApiErrorMessage(error) || error.message || 'Failed to update dispute');
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    const validFiles = files.filter(file => {
      if (file.size > 10 * 1024 * 1024) {
        toast.error(`${file.name} is too large. Max size is 10MB`);
        return false;
      }
      return true;
    });
    setUploadedFiles(prev => [...prev, ...validFiles].slice(0, 5));
  };

  const removeFile = (index: number) => {
    setUploadedFiles(prev => prev.filter((_, i) => i !== index));
  };

  const getFileIcon = (url: string) => {
    if (url.match(/\.(jpg|jpeg|png|gif|webp)$/i)) {
      return <Image className="h-4 w-4" />;
    }
    return <FileText className="h-4 w-4" />;
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="animate-pulse space-y-4">
            <div className="h-4 bg-muted rounded w-1/4"></div>
            <div className="h-20 bg-muted rounded"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold flex items-center gap-2">
          <Scale className="h-5 w-5" />
          {showAll ? 'All Disputes' : 'Payment Disputes'}
        </h3>
        {paymentId && (
          <Dialog open={createOpen} onOpenChange={setCreateOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" size="sm">
                <AlertTriangle className="h-4 w-4 mr-2" />
                File Dispute
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg">
              <DialogHeader>
                <DialogTitle>File a Payment Dispute</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 pt-4">
                <div className="space-y-2">
                  <Label>Dispute Type *</Label>
                  <Select value={newDispute.type} onValueChange={(v) => setNewDispute(p => ({ ...p, type: v }))}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select type..." />
                    </SelectTrigger>
                    <SelectContent>
                      {disputeTypes.map(t => (
                        <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Reason *</Label>
                  <Textarea
                    placeholder="Describe the issue in detail..."
                    value={newDispute.reason}
                    onChange={(e) => setNewDispute(p => ({ ...p, reason: e.target.value }))}
                    rows={4}
                  />
                </div>
                
                {/* Evidence Upload */}
                <div className="space-y-2">
                  <Label>Evidence (optional)</Label>
                  <div className="border-2 border-dashed border-border rounded-lg p-4">
                    <input
                      ref={fileInputRef}
                      type="file"
                      multiple
                      accept="image/*,.pdf,.doc,.docx"
                      onChange={handleFileSelect}
                      className="hidden"
                    />
                    <div className="text-center">
                      <Upload className="h-8 w-8 mx-auto text-muted-foreground mb-2" />
                      <p className="text-sm text-muted-foreground mb-2">
                        Upload screenshots, receipts, or documents
                      </p>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={uploadedFiles.length >= 5}
                      >
                        Select Files
                      </Button>
                      <p className="text-xs text-muted-foreground mt-2">
                        Max 5 files, 10MB each
                      </p>
                    </div>
                  </div>
                  
                  {uploadedFiles.length > 0 && (
                    <div className="space-y-2 mt-2">
                      {uploadedFiles.map((file, index) => (
                        <div key={index} className="flex items-center justify-between p-2 bg-muted/50 rounded">
                          <div className="flex items-center gap-2 text-sm truncate">
                            {file.type.startsWith('image/') ? (
                              <Image className="h-4 w-4 flex-shrink-0" />
                            ) : (
                              <FileText className="h-4 w-4 flex-shrink-0" />
                            )}
                            <span className="truncate">{file.name}</span>
                          </div>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => removeFile(index)}
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <Button onClick={handleCreateDispute} disabled={submitting} className="w-full">
                  {uploading ? 'Uploading evidence...' : submitting ? 'Submitting...' : 'Submit Dispute'}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        )}
      </div>

      {disputes.length === 0 ? (
        <Card>
          <CardContent className="p-6 text-center text-muted-foreground">
            <MessageSquare className="h-8 w-8 mx-auto mb-2 opacity-50" />
            <p>No disputes found</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {disputes.map((dispute) => {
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
                          {disputeTypes.find(t => t.value === dispute.dispute_type)?.label || dispute.dispute_type}
                        </Badge>
                        {showAll && dispute.shiftTitle && (
                          <span className="text-sm text-muted-foreground">
                            {dispute.shiftTitle}
                          </span>
                        )}
                      </div>
                      <p className="text-sm">{dispute.reason}</p>
                      
                      {/* Evidence Links */}
                      {dispute.evidence_urls && dispute.evidence_urls.length > 0 && (
                        <div className="flex flex-wrap gap-2 mt-2">
                          {dispute.evidence_urls.map((url, i) => (
                            <a
                              key={i}
                              href={url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-xs text-primary hover:underline bg-primary/10 px-2 py-1 rounded"
                            >
                              {getFileIcon(url)}
                              Evidence {i + 1}
                            </a>
                          ))}
                        </div>
                      )}
                      
                      <div className="flex items-center gap-4 text-xs text-muted-foreground">
                        <span>Filed: {format(new Date(dispute.created_at), 'MMM d, yyyy h:mm a')}</span>
                        {dispute.paymentAmount && (
                          <span>Amount: ${dispute.paymentAmount.toFixed(2)}</span>
                        )}
                      </div>
                      {dispute.resolution_notes && (
                        <div className="mt-2 p-2 bg-muted/50 rounded text-sm">
                          <strong>Resolution:</strong> {dispute.resolution_notes}
                        </div>
                      )}
                    </div>
                    {isAdmin && !dispute.status.startsWith('resolved') && dispute.status !== 'dismissed' && (
                      <Dialog>
                        <DialogTrigger asChild>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setSelectedDispute(dispute);
                              setNewStatus(dispute.status);
                            }}
                          >
                            Manage
                          </Button>
                        </DialogTrigger>
                        <DialogContent>
                          <DialogHeader>
                            <DialogTitle>Manage Dispute</DialogTitle>
                          </DialogHeader>
                          <div className="space-y-4 pt-4">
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
                              onClick={() => selectedDispute && handleUpdateStatus(selectedDispute.id, newStatus)}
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
    </div>
  );
}
