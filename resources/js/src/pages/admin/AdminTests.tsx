import { useState, useEffect } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  Play, 
  CheckCircle, 
  XCircle, 
  Clock, 
  Loader2, 
  Database,
  Users,
  Briefcase,
  CreditCard,
  Bell,
  Shield,
  MapPin,
  Zap,
  RefreshCw,
  Trash2,
  AlertTriangle,
  FileText,
  Download
} from 'lucide-react';
import { apiClient, getApiErrorMessage, unwrapData } from '@/api/client';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { useFeatureTests } from '@/hooks/useFeatureTests';
import { generateTestPDF } from '@/utils/generateTestPDF';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { TestDocumentationViewer } from '@/components/admin/TestDocumentationViewer';

interface DataStats {
  profiles: number;
  shifts: number;
  applications: number;
  payments: number;
  attendance: number;
  notifications: number;
  referrals: number;
  workerScores: number;
  disputes: number;
  verifications: number;
}


const AdminTests = () => {
  const { toast } = useToast();
  const { user } = useAuth();
  const { results, isRunning, runAllTests } = useFeatureTests();
  const [dataStats, setDataStats] = useState<DataStats | null>(null);
  const [loadingStats, setLoadingStats] = useState(true);
  const [seeding, setSeeding] = useState(false);
  const [clearing, setClearing] = useState(false);

  useEffect(() => {
    fetchDataStats();
  }, []);

  const fetchDataStats = async () => {
    setLoadingStats(true);
    try {
      const [dashboard, shifts, payments, users, referrals, disputes, verifications, notifications, attendance, alerts] =
        await Promise.all([
          unwrapData<{
            stats?: { totalUsers?: number };
            pending_actions?: { pendingApplications?: number };
          }>(await apiClient.get('/admin/dashboard')),
          unwrapData<unknown[]>(await apiClient.get('/shifts')) || [],
          unwrapData<unknown[]>(await apiClient.get('/payments')) || [],
          unwrapData<unknown[]>(await apiClient.get('/admin/users')) || [],
          unwrapData<{ referrals?: unknown[] }>(await apiClient.get('/admin/referrals')),
          unwrapData<unknown[]>(await apiClient.get('/disputes')) || [],
          unwrapData<unknown[]>(await apiClient.get('/admin/verifications')) || [],
          unwrapData<unknown[]>(await apiClient.get('/notifications')) || [],
          unwrapData<unknown[]>(await apiClient.get('/attendance')) || [],
          unwrapData<unknown[]>(await apiClient.get('/admin/alerts')) || [],
        ]);

      setDataStats({
        profiles: users.length || dashboard?.stats?.totalUsers || 0,
        shifts: shifts.length,
        applications: dashboard?.pending_actions?.pendingApplications || 0,
        payments: payments.length,
        attendance: attendance.length,
        notifications: notifications.length,
        referrals: referrals?.referrals?.length || 0,
        workerScores: 0,
        disputes: disputes.length,
        verifications: verifications.length,
      });
    } catch (error) {
      console.error('Error fetching stats:', error);
    } finally {
      setLoadingStats(false);
    }
  };

  const seedTestData = async () => {
    setSeeding(true);
    try {
      if (!user) {
        toast({
          title: 'Error',
          description: 'You must be logged in to seed data',
          variant: 'destructive'
        });
        return;
      }

      const shiftPayloads = [
        {
          title: 'Test Warehouse Associate',
          description: 'Test shift for QA purposes',
          location_address: '123 Test Street, Test City, TS 12345',
          location_lat: 40.7128,
          location_lng: -74.0060,
          shift_date: new Date(Date.now() + 86400000).toISOString().split('T')[0],
          start_time: '09:00',
          end_time: '17:00',
          hourly_rate: 20,
          spots_available: 3,
          status: 'open',
          is_urgent: false,
          required_skills: ['Lifting', 'Inventory'],
        },
        {
          title: 'Test Event Staff (Urgent)',
          description: 'Urgent test shift for QA',
          location_address: '456 Event Ave, Test City, TS 12345',
          location_lat: 40.7580,
          location_lng: -73.9855,
          shift_date: new Date().toISOString().split('T')[0],
          start_time: '18:00',
          end_time: '23:00',
          hourly_rate: 25,
          spots_available: 5,
          status: 'open',
          is_urgent: true,
          required_skills: ['Customer Service'],
        },
      ];

      for (const payload of shiftPayloads) {
        unwrapData(await apiClient.post('/shifts', payload));
      }

      toast({ title: 'Success', description: 'Test data seeded successfully' });
      fetchDataStats();
    } catch (error: any) {
      console.error('Error seeding data:', error);
      toast({
        title: 'Error',
        description: getApiErrorMessage(error) || 'Failed to seed test data',
        variant: 'destructive'
      });
    } finally {
      setSeeding(false);
    }
  };

  const clearTestData = async () => {
    setClearing(true);
    try {
      const shifts = unwrapData<Array<{ id: string; title?: string }>>(await apiClient.get('/shifts')) || [];
      const testShifts = shifts.filter((s) => String(s.title || '').toLowerCase().startsWith('test'));
      await Promise.all(testShifts.map((s) => apiClient.delete(`/shifts/${s.id}`)));

      toast({ title: 'Success', description: 'Test data cleared' });
      fetchDataStats();
    } catch (error: any) {
      console.error('Error clearing data:', error);
      toast({
        title: 'Error',
        description: getApiErrorMessage(error) || 'Failed to clear test data',
        variant: 'destructive'
      });
    } finally {
      setClearing(false);
    }
  };

  const passed = results.filter(r => r.status === 'passed').length;
  const failed = results.filter(r => r.status === 'failed').length;
  const pending = results.filter(r => r.status === 'pending' || r.status === 'running').length;

  const statCards = dataStats ? [
    { label: 'Profiles', value: dataStats.profiles, icon: <Users className="w-4 h-4" /> },
    { label: 'Shifts', value: dataStats.shifts, icon: <Briefcase className="w-4 h-4" /> },
    { label: 'Applications', value: dataStats.applications, icon: <Users className="w-4 h-4" /> },
    { label: 'Payments', value: dataStats.payments, icon: <CreditCard className="w-4 h-4" /> },
    { label: 'Attendance', value: dataStats.attendance, icon: <MapPin className="w-4 h-4" /> },
    { label: 'Notifications', value: dataStats.notifications, icon: <Bell className="w-4 h-4" /> },
    { label: 'Referrals', value: dataStats.referrals, icon: <Users className="w-4 h-4" /> },
    { label: 'Worker Scores', value: dataStats.workerScores, icon: <Zap className="w-4 h-4" /> },
    { label: 'Disputes', value: dataStats.disputes, icon: <Shield className="w-4 h-4" /> },
    { label: 'Verifications', value: dataStats.verifications, icon: <Shield className="w-4 h-4" /> },
  ] : [];

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl lg:text-3xl font-bold text-foreground">
              System Tests & Data Management
            </h1>
            <p className="text-muted-foreground mt-1">
              Run comprehensive feature tests and manage test data
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={fetchDataStats} disabled={loadingStats}>
              <RefreshCw className={`w-4 h-4 mr-2 ${loadingStats ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>
        </div>

        <Tabs defaultValue="docs" className="space-y-4">
          <TabsList>
            <TabsTrigger value="docs">
              <FileText className="w-4 h-4 mr-2" />
              Documentation
            </TabsTrigger>
            <TabsTrigger value="tests">Feature Tests</TabsTrigger>
            <TabsTrigger value="data">Data Overview</TabsTrigger>
            <TabsTrigger value="manage">Test Data</TabsTrigger>
          </TabsList>

          <TabsContent value="docs" className="space-y-4">
            <Card className="border-border">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="font-display flex items-center gap-2">
                      <FileText className="w-5 h-5" />
                      Comprehensive Test Documentation
                    </CardTitle>
                  <CardDescription>
                      96 step-by-step test cases with Verify/Result markers across all platform features
                    </CardDescription>
                  </div>
                  <div className="flex gap-2">
                    <Button 
                      onClick={() => {
                        try {
                          generateTestPDF();
                          toast({
                            title: "PDF Downloaded",
                            description: "Test plan PDF has been generated and downloaded.",
                          });
                        } catch (error) {
                          console.error('Error generating PDF:', error);
                          toast({
                            title: "Error",
                            description: "Failed to generate PDF. Please try again.",
                            variant: "destructive",
                          });
                        }
                      }}
                    >
                      <Download className="w-4 h-4 mr-2" />
                      Download PDF
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <TestDocumentationViewer />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="tests" className="space-y-4">
            {/* Test Controls */}
            <Card className="border-border">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="font-display flex items-center gap-2">
                      <Database className="w-5 h-5" />
                      Feature Test Suite
                    </CardTitle>
                    <CardDescription>
                      Comprehensive tests for all platform features
                    </CardDescription>
                  </div>
                  <Button 
                    variant="cta" 
                    onClick={runAllTests} 
                    disabled={isRunning}
                  >
                    {isRunning ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Running...
                      </>
                    ) : (
                      <>
                        <Play className="w-4 h-4 mr-2" />
                        Run All Tests
                      </>
                    )}
                  </Button>
                </div>
              </CardHeader>
              {results.length > 0 && (
                <CardContent>
                  <div className="flex gap-4 mb-4">
                    <Badge className="bg-success/10 text-success">
                      <CheckCircle className="w-3 h-3 mr-1" />
                      {passed} Passed
                    </Badge>
                    <Badge className="bg-destructive/10 text-destructive">
                      <XCircle className="w-3 h-3 mr-1" />
                      {failed} Failed
                    </Badge>
                    {pending > 0 && (
                      <Badge className="bg-muted">
                        <Clock className="w-3 h-3 mr-1" />
                        {pending} Pending
                      </Badge>
                    )}
                  </div>
                </CardContent>
              )}
            </Card>

            {/* Test Results */}
            {results.length > 0 && (
              <Card className="border-border">
                <CardHeader>
                  <CardTitle className="font-display">Test Results</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {results.map((result) => (
                      <div
                        key={result.name}
                        className="flex items-center justify-between p-3 rounded-lg bg-secondary/50"
                      >
                        <div className="flex items-center gap-3">
                          {result.status === 'passed' && (
                            <CheckCircle className="w-5 h-5 text-success" />
                          )}
                          {result.status === 'failed' && (
                            <XCircle className="w-5 h-5 text-destructive" />
                          )}
                          {result.status === 'running' && (
                            <Loader2 className="w-5 h-5 text-accent animate-spin" />
                          )}
                          {result.status === 'pending' && (
                            <Clock className="w-5 h-5 text-muted-foreground" />
                          )}
                          <div>
                            <p className="font-medium text-foreground">{result.name}</p>
                            {result.message && (
                              <p className="text-sm text-muted-foreground">{result.message}</p>
                            )}
                          </div>
                        </div>
                        {result.duration !== undefined && (
                          <span className="text-xs text-muted-foreground">
                            {result.duration}ms
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="data" className="space-y-4">
            {/* Data Stats */}
            <Card className="border-border">
              <CardHeader>
                <CardTitle className="font-display">Database Overview</CardTitle>
                <CardDescription>Current data counts across all tables</CardDescription>
              </CardHeader>
              <CardContent>
                {loadingStats ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="w-6 h-6 animate-spin text-accent" />
                  </div>
                ) : (
                  <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                    {statCards.map((stat) => (
                      <div
                        key={stat.label}
                        className="p-4 rounded-xl bg-secondary/50 text-center"
                      >
                        <div className="flex items-center justify-center gap-2 mb-2 text-muted-foreground">
                          {stat.icon}
                          <span className="text-sm">{stat.label}</span>
                        </div>
                        <p className="text-2xl font-display font-bold text-foreground">
                          {stat.value}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="manage" className="space-y-4">
            <Card className="border-border">
              <CardHeader>
                <CardTitle className="font-display">Test Data Management</CardTitle>
                <CardDescription>
                  Seed test data for development or clear test records
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid md:grid-cols-2 gap-4">
                  <Card className="border-border bg-accent/5">
                    <CardContent className="pt-6">
                      <h3 className="font-semibold text-foreground mb-2">Seed Test Data</h3>
                      <p className="text-sm text-muted-foreground mb-4">
                        Create sample shifts, notifications, and alerts for testing purposes.
                      </p>
                      <Button 
                        onClick={seedTestData} 
                        disabled={seeding}
                        className="w-full"
                      >
                        {seeding ? (
                          <>
                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            Seeding...
                          </>
                        ) : (
                          <>
                            <Database className="w-4 h-4 mr-2" />
                            Seed Test Data
                          </>
                        )}
                      </Button>
                    </CardContent>
                  </Card>

                  <Card className="border-border bg-destructive/5">
                    <CardContent className="pt-6">
                      <h3 className="font-semibold text-foreground mb-2">Clear Test Data</h3>
                      <p className="text-sm text-muted-foreground mb-4">
                        Remove all records with "Test" prefix. Real data is preserved.
                      </p>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button 
                            variant="destructive" 
                            disabled={clearing}
                            className="w-full"
                          >
                            {clearing ? (
                              <>
                                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                Clearing...
                              </>
                            ) : (
                              <>
                                <Trash2 className="w-4 h-4 mr-2" />
                                Clear Test Data
                              </>
                            )}
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle className="flex items-center gap-2">
                              <AlertTriangle className="w-5 h-5 text-destructive" />
                              Clear Test Data?
                            </AlertDialogTitle>
                            <AlertDialogDescription>
                              This will delete all records with "Test" in their title or marked as test data. 
                              Regular data will not be affected.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction onClick={clearTestData}>
                              Clear Test Data
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </CardContent>
                  </Card>
                </div>

                <Card className="border-border bg-cta/5">
                  <CardContent className="pt-6">
                    <div className="flex items-start gap-4">
                      <AlertTriangle className="w-6 h-6 text-cta flex-shrink-0" />
                      <div>
                        <h3 className="font-semibold text-foreground mb-1">Important Notes</h3>
                        <ul className="text-sm text-muted-foreground space-y-1">
                          <li>• Test data is prefixed with "Test" for easy identification</li>
                          <li>• Seeding requires an active login session</li>
                          <li>• Only test-prefixed data is removed during clearing</li>
                          <li>• Run tests after seeding to verify system integrity</li>
                        </ul>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
};

export default AdminTests;
