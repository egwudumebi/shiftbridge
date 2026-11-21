import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { AdminNotificationCenter } from '@/components/admin/AdminNotificationCenter';
import { EscalationRulesManager } from '@/components/admin/EscalationRulesManager';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

const AdminNotifications = () => {
  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Notification Center</h1>
          <p className="text-muted-foreground">
            Monitor system alerts, dispute SLAs, and manage escalation rules
          </p>
        </div>

        <Tabs defaultValue="notifications">
          <TabsList>
            <TabsTrigger value="notifications">Alerts & SLA Tracking</TabsTrigger>
            <TabsTrigger value="rules">Escalation Rules</TabsTrigger>
          </TabsList>

          <TabsContent value="notifications" className="mt-6">
            <AdminNotificationCenter />
          </TabsContent>

          <TabsContent value="rules" className="mt-6">
            <EscalationRulesManager />
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
};

export default AdminNotifications;
