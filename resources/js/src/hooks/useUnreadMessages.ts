import { useState, useEffect } from 'react';
import { apiClient, unwrapData } from '@/api/client';
import { useAuth } from '@/contexts/AuthContext';

export const useUnreadMessages = () => {
  const { user } = useAuth();
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const fetchUnreadCount = async () => {
    if (!user) return;

    try {
      const data = unwrapData<{ count: number }>(await apiClient.get('/messages/unread-count'));
      setUnreadCount(data?.count || 0);
    } catch (error) {
      console.error('Error fetching unread messages count:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!user) {
      setUnreadCount(0);
      setLoading(false);
      return;
    }

    fetchUnreadCount();
    const interval = window.setInterval(fetchUnreadCount, 30000);
    return () => window.clearInterval(interval);
  }, [user]);

  return { unreadCount, loading, refetch: fetchUnreadCount };
};
