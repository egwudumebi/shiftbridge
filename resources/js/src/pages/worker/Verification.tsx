import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { WorkerVerificationFlow } from '@/components/workers/WorkerVerificationFlow';

const Verification = () => {
  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Identity Verification</h1>
          <p className="text-muted-foreground">
            Complete verification to unlock verified-only opportunities and build trust with employers.
          </p>
        </div>

        <WorkerVerificationFlow />
      </div>
    </DashboardLayout>
  );
};

export default Verification;
