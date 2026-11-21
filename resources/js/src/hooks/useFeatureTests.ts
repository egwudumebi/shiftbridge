import { useState } from 'react';
import { apiClient, getApiErrorMessage, getAuthToken, unwrapData } from '@/api/client';
import { useToast } from '@/hooks/use-toast';

interface TestResult {
  name: string;
  status: 'pending' | 'running' | 'passed' | 'failed';
  message?: string;
  duration?: number;
}

export const useFeatureTests = () => {
  const { toast } = useToast();
  const [results, setResults] = useState<TestResult[]>([]);
  const [isRunning, setIsRunning] = useState(false);

  const updateResult = (name: string, update: Partial<TestResult>) => {
    setResults(prev => prev.map(r => r.name === name ? { ...r, ...update } : r));
  };

  const runTest = async (
    name: string,
    testFn: () => Promise<{ success: boolean; message: string }>
  ) => {
    updateResult(name, { status: 'running' });
    const startTime = Date.now();

    try {
      const result = await testFn();
      updateResult(name, {
        status: result.success ? 'passed' : 'failed',
        message: result.message,
        duration: Date.now() - startTime
      });
      return result.success;
    } catch (error: any) {
      updateResult(name, {
        status: 'failed',
        message: getApiErrorMessage(error) || 'Unknown error',
        duration: Date.now() - startTime
      });
      return false;
    }
  };

  const runAllTests = async () => {
    setIsRunning(true);

    const testNames = [
      'API Connection',
      'Authentication Check',
      'Platform Settings',
      'Admin Dashboard',
      'Shifts API',
      'Payments API',
      'Notifications',
      'Referrals System',
      'Worker Verifications',
      'System Alerts',
      'Disputes System',
      'Mapbox Token',
    ];

    setResults(testNames.map(name => ({ name, status: 'pending' as const })));

    await runTest('API Connection', async () => {
      const data = unwrapData(await apiClient.get('/platform-settings'));
      return { success: true, message: `Platform settings reachable (${Array.isArray(data) ? data.length : 0} keys)` };
    });

    await runTest('Authentication Check', async () => {
      const token = getAuthToken();
      return {
        success: true,
        message: token ? 'Logged in with API token' : 'No active session (guest mode)'
      };
    });

    await runTest('Platform Settings', async () => {
      const data = unwrapData<Array<{ key: string }>>(await apiClient.get('/platform-settings')) || [];
      return { success: true, message: `${data.length} platform settings loaded` };
    });

    await runTest('Admin Dashboard', async () => {
      const data = unwrapData<{ stats?: { totalUsers?: number; activeShifts?: number } }>(
        await apiClient.get('/admin/dashboard')
      );
      return {
        success: true,
        message: `Users: ${data?.stats?.totalUsers ?? 0}, active shifts: ${data?.stats?.activeShifts ?? 0}`
      };
    });

    await runTest('Shifts API', async () => {
      const data = unwrapData<Array<{ status: string }>>(await apiClient.get('/shifts')) || [];
      const statusCounts = data.reduce((acc: Record<string, number>, s) => {
        acc[s.status] = (acc[s.status] || 0) + 1;
        return acc;
      }, {});
      return {
        success: true,
        message: `${data.length} shifts. Statuses: ${JSON.stringify(statusCounts)}`
      };
    });

    await runTest('Payments API', async () => {
      const data = unwrapData<Array<{ amount?: number }>>(await apiClient.get('/payments')) || [];
      const total = data.reduce((sum, p) => sum + Number(p.amount || 0), 0);
      return {
        success: true,
        message: `${data.length} payments. Total: $${total.toFixed(2)}`
      };
    });

    await runTest('Notifications', async () => {
      const data = unwrapData<unknown[]>(await apiClient.get('/notifications')) || [];
      return { success: true, message: `${data.length} notifications in system` };
    });

    await runTest('Referrals System', async () => {
      const data = unwrapData<{ referrals?: unknown[]; commissions?: unknown[] }>(
        await apiClient.get('/admin/referrals')
      );
      return {
        success: true,
        message: `${data?.referrals?.length || 0} referrals, ${data?.commissions?.length || 0} commissions`
      };
    });

    await runTest('Worker Verifications', async () => {
      const data = unwrapData<Array<{ verification_status?: string }>>(
        await apiClient.get('/admin/verifications')
      ) || [];
      const statusCounts = data.reduce((acc: Record<string, number>, v) => {
        const key = v.verification_status || 'unknown';
        acc[key] = (acc[key] || 0) + 1;
        return acc;
      }, {});
      return {
        success: true,
        message: `${data.length} verifications. Statuses: ${JSON.stringify(statusCounts)}`
      };
    });

    await runTest('System Alerts', async () => {
      const data = unwrapData<unknown[]>(await apiClient.get('/admin/alerts')) || [];
      return { success: true, message: `${data.length} system alerts` };
    });

    await runTest('Disputes System', async () => {
      const data = unwrapData<Array<{ status: string }>>(await apiClient.get('/disputes')) || [];
      const statusCounts = data.reduce((acc: Record<string, number>, d) => {
        acc[d.status] = (acc[d.status] || 0) + 1;
        return acc;
      }, {});
      return {
        success: true,
        message: `${data.length} disputes. Statuses: ${JSON.stringify(statusCounts)}`
      };
    });

    await runTest('Mapbox Token', async () => {
      try {
        const data = unwrapData<{ token?: string }>(await apiClient.get('/mapbox-token'));
        return {
          success: true,
          message: data?.token ? 'Mapbox token configured' : 'Token not set'
        };
      } catch (e: any) {
        return {
          success: false,
          message: getApiErrorMessage(e) || 'Mapbox token error'
        };
      }
    });

    setIsRunning(false);

    toast({
      title: 'Tests Complete',
      description: 'Feature tests finished against Laravel APIs',
    });
  };

  return {
    results,
    isRunning,
    runAllTests
  };
};
