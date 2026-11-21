import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { AttendanceView } from '@/components/employer/AttendanceView';

const Attendance = () => {
  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="font-display text-2xl lg:text-3xl font-bold text-foreground">
            Attendance Tracking
          </h1>
          <p className="text-muted-foreground mt-1">
            Monitor worker check-ins, check-outs, and location verification
          </p>
        </div>

        {/* Attendance Records */}
        <AttendanceView />
      </div>
    </DashboardLayout>
  );
};

export default Attendance;
