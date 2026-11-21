import { useState } from 'react';
import { DollarSign, Loader2, AlertTriangle, CheckCircle, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { apiClient, getApiErrorMessage, unwrapData } from '@/api/client';
import { toast } from 'sonner';

interface PayoutProcessorProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  payment: {
    id: string;
    amount: number;
    worker_payout: number;
    platform_fee: number;
    status: string;
    worker_id: string;
    shift_id: string;
  };
  onPayoutComplete: () => void;
}

export const PayoutProcessor = ({
  open,
  onOpenChange,
  payment,
  onPayoutComplete,
}: PayoutProcessorProps) => {
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleProcessPayout = async () => {
    setIsProcessing(true);
    setError(null);

    try {
      unwrapData(await apiClient.post(`/payments/${payment.id}/release`));

      toast.success(`Payout of $${payment.worker_payout.toFixed(2)} processed successfully!`);
      onPayoutComplete();
      onOpenChange(false);
    } catch (err) {
      const message = getApiErrorMessage(err) || 'Failed to process payout';
      setError(message);
      toast.error(message);
    } finally {
      setIsProcessing(false);
    }
  };

  const canProcess = payment.status === 'paid' && !payment.status.includes('transferred');

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <DollarSign className="w-5 h-5 text-success" />
            Process Worker Payout
          </DialogTitle>
          <DialogDescription>
            Transfer funds to the worker's connected Stripe account.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Payment Details */}
          <div className="rounded-lg border p-4 space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">Total Amount</span>
              <span className="font-medium">${payment.amount.toFixed(2)}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">Platform Fee (10%)</span>
              <span className="text-sm">-${payment.platform_fee.toFixed(2)}</span>
            </div>
            <div className="border-t pt-3 flex justify-between items-center">
              <span className="font-medium">Worker Payout</span>
              <span className="text-lg font-bold text-success">
                ${payment.worker_payout.toFixed(2)}
              </span>
            </div>
          </div>

          {/* Status Badge */}
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground">Current Status:</span>
            <Badge variant={payment.status === 'paid' ? 'default' : 'secondary'}>
              {payment.status}
            </Badge>
          </div>

          {/* Warning if not ready */}
          {!canProcess && (
            <div className="flex items-start gap-2 bg-warning/10 text-warning p-3 rounded-lg">
              <AlertTriangle className="w-5 h-5 mt-0.5 flex-shrink-0" />
              <div className="text-sm">
                {payment.status === 'transferred' ? (
                  <span>This payment has already been transferred to the worker.</span>
                ) : payment.status !== 'paid' ? (
                  <span>Payment must be in "paid" status before processing payout. Current status: {payment.status}</span>
                ) : (
                  <span>This payment is not ready for payout.</span>
                )}
              </div>
            </div>
          )}

          {/* Error Display */}
          {error && (
            <div className="flex items-start gap-2 bg-destructive/10 text-destructive p-3 rounded-lg">
              <AlertTriangle className="w-5 h-5 mt-0.5 flex-shrink-0" />
              <div className="text-sm">{error}</div>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isProcessing}
          >
            Cancel
          </Button>
          <Button
            onClick={handleProcessPayout}
            disabled={!canProcess || isProcessing}
            className="bg-success hover:bg-success/90"
          >
            {isProcessing ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Processing...
              </>
            ) : (
              <>
                <CheckCircle className="w-4 h-4 mr-2" />
                Process Payout
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
