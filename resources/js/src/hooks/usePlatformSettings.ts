import { useState, useEffect, useCallback } from 'react';
import { apiClient } from '@/api/client';
import { toast } from 'sonner';

export interface PlatformSettings {
  platform_fee_percent: number;
  referral_commission_percent: number;
  min_hourly_rate: number;
  max_hourly_rate: number;
  auto_approve_workers: boolean;
  auto_approve_employers: boolean;
  maintenance_mode: boolean;
  support_email: string;
}

const defaultSettings: PlatformSettings = {
  platform_fee_percent: 10,
  referral_commission_percent: 50,
  min_hourly_rate: 15,
  max_hourly_rate: 100,
  auto_approve_workers: false,
  auto_approve_employers: false,
  maintenance_mode: false,
  support_email: 'support@shiftwork.com',
};

export const usePlatformSettings = () => {
  const [settings, setSettings] = useState<PlatformSettings>(defaultSettings);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const fetchSettings = useCallback(async () => {
    try {
      setLoading(true);
      const { data } = await apiClient.get('/platform-settings');
      const rows = data?.data ?? [];

      if (rows) {
        const loadedSettings = { ...defaultSettings };
        rows.forEach((row) => {
          const key = row.key as keyof PlatformSettings;
          if (key in loadedSettings) {
            const value = row.value;
            // Parse JSON value appropriately - handle both raw values and stringified values
            if (typeof value === 'string') {
              try {
                (loadedSettings as Record<string, unknown>)[key] = JSON.parse(value);
              } catch {
                (loadedSettings as Record<string, unknown>)[key] = value;
              }
            } else {
              (loadedSettings as Record<string, unknown>)[key] = value;
            }
          }
        });
        setSettings(loadedSettings);
      }
    } catch (error) {
      console.error('Error fetching platform settings:', error);
      toast.error('Failed to load platform settings');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  const updateSetting = <K extends keyof PlatformSettings>(
    key: K,
    value: PlatformSettings[K]
  ) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
  };

  const saveSettings = async () => {
    setSaving(true);
    try {
      await apiClient.put('/platform-settings', {
        settings,
      });

      toast.success('Settings saved successfully');
    } catch (error) {
      console.error('Error saving platform settings:', error);
      toast.error('Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  return {
    settings,
    loading,
    saving,
    updateSetting,
    saveSettings,
    refetch: fetchSettings,
  };
};
