import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { apiClient, getApiErrorMessage, unwrapData } from '@/api/client';
import { toast } from 'sonner';
import { Shield, Clock, DollarSign, Loader2, ExternalLink } from 'lucide-react';

interface EscrowApprovalDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  applicationId: string;
  workerId: string;
  workerName: string;
  shiftId: string;
  shiftTitle: string;
  shiftDate: string;
  hourlyRate: number;
  estimatedHours: number;
  onSuccess?: () => void;
}

export const EscrowApprovalDialog = ({
  open,
  onOpenChange,
  applicationId,
  workerId,
  workerName,
  shiftId,
  shiftTitle,
  shiftDate,
  hourlyRate,
  estimatedHours,
  onSuccess,
}: EscrowApprovalDialogProps) => {
  const [loading, setLoading] = useState(false);

  const estimatedAmount = hourlyRate * estimatedHours;
  const platformFee = estimatedAmount * 0.10;
  const totalCharge = estimatedAmount + platformFee;

  const handleProceedToPayment = async () => {
    setLoading(true);
    try {
      const data = unwrapData<{ url?: string | null; held?: boolean }>(await apiClient.post('/payments/escrow', {
        shift_id: shiftId,
        worker_id: workerId,
        application_id: applicationId,
      }));

      if (data?.url) {
        toast.success('Redirecting to Stripe Checkout...');
        window.location.href = data.url;
        return;
      }

      toast.success('Payment held in escrow and worker approved.');
      onOpenChange(false);
      onSuccess?.();
    } catch (error: any) {
      console.error('Error initiating escrow payment:', error);
      toast.error(getApiErrorMessage(error) || error.message || 'Failed to initiate payment. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-blue-500" />
            Secure Payment for Worker Approval
          </DialogTitle>
          <DialogDescription>
            To approve {workerName} for this shift, you'll need to secure the payment in escrow.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Shift Details */}
          <div className="p-4 rounded-lg bg-muted/50">
            <h4 className="font-medium mb-2">{shiftTitle}</h4>
            <p className="text-sm text-muted-foreground">{shiftDate}</p>
          </div>

          {/* Payment Breakdown */}
          <div className="space-y-3">
            <div className="flex justify-between items-center text-sm">
              <span className="text-muted-foreground">Estimated hours</span>
              <span className="font-medium">{estimatedHours.toFixed(1)} hrs</span>
            </div>
            <div className="flex justify-between items-center text-sm">
              <span className="text-muted-foreground">Hourly rate</span>
              <span className="font-medium">${hourlyRate.toFixed(2)}/hr</span>
            </div>
            <div className="flex justify-between items-center text-sm">
              <span className="text-muted-foreground">Worker payment</span>
              <span className="font-medium">${estimatedAmount.toFixed(2)}</span>
            </div>
            <div className="flex justify-between items-center text-sm">
              <span className="text-muted-foreground">Platform fee (10%)</span>
              <span className="font-medium">${platformFee.toFixed(2)}</span>
            </div>
            <div className="border-t pt-2 flex justify-between items-center">
              <span className="font-semibold">Total to pay</span>
              <span className="font-bold text-lg">${totalCharge.toFixed(2)}</span>
            </div>
          </div>

          {/* Escrow Info */}
          <div className="p-3 rounded-lg bg-blue-500/10 border border-blue-500/20">
            <div className="flex items-start gap-2">
              <Shield className="w-4 h-4 text-blue-600 mt-0.5" />
              <div className="text-sm">
                <p className="font-medium text-blue-700">Secure Escrow Payment</p>
                <p className="text-blue-600/80 mt-1">
                  Payment is held securely until the shift is completed. After completion, 
                  funds are released to the worker after a 24-hour review period.
                </p>
              </div>
            </div>
          </div>

          {/* Adjustment Notice */}
          <div className="p-3 rounded-lg bg-muted">
            <div className="flex items-start gap-2">
              <Clock className="w-4 h-4 text-muted-foreground mt-0.5" />
              <p className="text-sm text-muted-foreground">
                Final payment will be adjusted based on actual hours worked. 
                You'll be charged more or refunded if actual differs from estimated.
              </p>
            </div>
          </div>
        </div>

        <DialogFooter className="flex-col sm:flex-row gap-2">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={loading}
          >
            Cancel
          </Button>
          <Button
            onClick={handleProceedToPayment}
            disabled={loading}
            className="gap-2"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <DollarSign className="w-4 h-4" />
            )}
            Pay ${totalCharge.toFixed(2)} & Approve
            <ExternalLink className="w-3 h-3" />
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
