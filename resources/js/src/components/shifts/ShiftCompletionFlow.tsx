import { useState } from 'react';
import { CheckCircle, Loader2, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { RatingDialog } from './RatingDialog';
import { apiClient, getApiErrorMessage } from '@/api/client';
import { toast } from 'sonner';

interface ApprovedWorker {
  applicationId: string;
  workerId: string;
  workerName: string;
}

interface ShiftCompletionFlowProps {
  shiftId: string;
  shiftTitle: string;
  shiftStatus: string;
  employerId: string;
  approvedWorkers: ApprovedWorker[];
  onComplete: () => void;
}

export const ShiftCompletionFlow = ({
  shiftId,
  shiftTitle,
  shiftStatus,
  employerId,
  approvedWorkers,
  onComplete,
}: ShiftCompletionFlowProps) => {
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [isCompleting, setIsCompleting] = useState(false);
  const [showRatingDialog, setShowRatingDialog] = useState(false);
  const [currentWorkerIndex, setCurrentWorkerIndex] = useState(0);
  const [ratedWorkers, setRatedWorkers] = useState<Set<string>>(new Set());

  const canComplete =
    (shiftStatus === 'filled' || shiftStatus === 'in_progress') &&
    approvedWorkers.length > 0;

  const handleCompleteShift = async () => {
    setIsCompleting(true);
    try {
      await apiClient.post(`/shifts/${shiftId}/complete`);
      toast.success('Shift marked as completed. Payments were calculated for checked-in workers.');
      setShowConfirmDialog(false);

      if (approvedWorkers.length > 0) {
        setCurrentWorkerIndex(0);
        setShowRatingDialog(true);
      } else {
        onComplete();
      }
    } catch (error) {
      console.error('Error completing shift:', error);
      toast.error(getApiErrorMessage(error) || 'Failed to complete shift');
    } finally {
      setIsCompleting(false);
    }
  };

  const handleRatingComplete = () => {
    const workerId = approvedWorkers[currentWorkerIndex]?.workerId;
    if (workerId) {
      setRatedWorkers(prev => new Set([...prev, workerId]));
    }

    if (currentWorkerIndex < approvedWorkers.length - 1) {
      setCurrentWorkerIndex(prev => prev + 1);
    } else {
      setShowRatingDialog(false);
      onComplete();
    }
  };

  const handleSkipRating = () => {
    if (currentWorkerIndex < approvedWorkers.length - 1) {
      setCurrentWorkerIndex(prev => prev + 1);
    } else {
      setShowRatingDialog(false);
      onComplete();
    }
  };

  if (!canComplete) return null;

  const currentWorker = approvedWorkers[currentWorkerIndex];

  return (
    <>
      <Button
        onClick={() => setShowConfirmDialog(true)}
        className="bg-success hover:bg-success/90 text-success-foreground"
      >
        <CheckCircle className="w-4 h-4 mr-2" />
        Mark as Completed
      </Button>

      <AlertDialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <CheckCircle className="w-5 h-5 text-success" />
              Complete Shift?
            </AlertDialogTitle>
            <AlertDialogDescription className="space-y-3">
              <p>
                This will mark "{shiftTitle}" as completed. This action:
              </p>
              <ul className="list-disc pl-5 space-y-1 text-sm">
                <li>Automatically checks out all workers still on shift</li>
                <li>Calculates payment for all workers based on actual hours worked</li>
                <li>Notifies all {approvedWorkers.length} assigned worker(s)</li>
                <li>Disables further check-in/check-out for this shift</li>
                <li>Allows you to rate each worker</li>
              </ul>
              {approvedWorkers.length === 0 && (
                <div className="flex items-center gap-2 text-warning bg-warning/10 p-3 rounded-lg mt-3">
                  <AlertTriangle className="w-4 h-4" />
                  <span className="text-sm">No workers were approved for this shift</span>
                </div>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isCompleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleCompleteShift}
              disabled={isCompleting}
              className="bg-success hover:bg-success/90"
            >
              {isCompleting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Completing...
                </>
              ) : (
                <>
                  <CheckCircle className="w-4 h-4 mr-2" />
                  Complete & Rate Workers
                </>
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {currentWorker && (
        <RatingDialog
          open={showRatingDialog}
          onOpenChange={(open) => {
            if (!open) handleSkipRating();
          }}
          shiftId={shiftId}
          shiftTitle={shiftTitle}
          workerId={currentWorker.workerId}
          workerName={currentWorker.workerName}
          employerId={employerId}
          onRatingComplete={handleRatingComplete}
        />
      )}
    </>
  );
};
