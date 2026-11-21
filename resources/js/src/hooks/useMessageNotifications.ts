import { useEffect, useRef, useCallback, useContext } from 'react';
import { toast } from 'sonner';
import { apiClient, getApiErrorMessage, unwrapData } from '@/api/client';
import { AuthContext, type UserRole } from '@/contexts/AuthContext';

interface MessageNotification {
  id: string;
  type: string;
  title: string;
  message: string;
  created_at: string;
}

const NOTIFICATION_SOUND_URL = 'data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdH2JkJaYk4+LhH93b2lmZ2tydHd4eHd1cm5pZWJfXl9hZWlucnZ5fH+ChYiKi4yNjYyMi4qJh4WDgX97eHVycG5sa2ppaGhpaWprbW9xc3V3eXt9f4GDhYeJiouMjY2NjY2Mi4qJiIaFg4GAf359fHt6enp6enp7fH1+f4GCg4SFhoeIiYqKi4uLi4uLioqJiIeGhYSCgYB/fn18e3t6enp6ent7fH1+f4CBgoOEhYaHiImJioqLi4uLi4qKiYiHhoWEg4KBgH9+fXx7e3p6enp6e3t8fX5/gIGCg4SFhoeIiYmKiouLi4uLioqJiIeGhYSCgYB/fn18e3t6enp6ent7fH1+f4CBgoOEhYaHiImJioqLi4uLi4qKiYiHhoWEg4KBgH9+fXx7e3t6';

export const useMessageNotifications = () => {
  const authContext = useContext(AuthContext);
  const user = authContext?.user ?? null;
  const role: UserRole | null = authContext?.role ?? null;
  const seenIds = useRef<Set<string>>(new Set());
  const primed = useRef(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    audioRef.current = new Audio(NOTIFICATION_SOUND_URL);
    audioRef.current.volume = 0.5;
  }, []);

  const playNotificationSound = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.currentTime = 0;
      audioRef.current.play().catch((err) => {
        console.log('Could not play notification sound:', err);
      });
    }
  }, []);

  const showBrowserNotification = useCallback(async (title: string, body: string) => {
    if (!('Notification' in window)) {
      return;
    }

    if (Notification.permission === 'granted') {
      new Notification(title, {
        body,
        icon: '/favicon.png',
        badge: '/favicon.png',
        tag: 'message-notification',
        requireInteraction: false,
      });
    } else if (Notification.permission !== 'denied') {
      const permission = await Notification.requestPermission();
      if (permission === 'granted') {
        new Notification(title, {
          body,
          icon: '/favicon.png',
          badge: '/favicon.png',
          tag: 'message-notification',
        });
      }
    }
  }, []);

  useEffect(() => {
    if (!user) return;

    const poll = async () => {
      try {
        const items = unwrapData<MessageNotification[]>(await apiClient.get('/notifications')) || [];
        const messageItems = items.filter((n) =>
          String(n.type || '').toLowerCase().includes('message')
        );

        if (!primed.current) {
          messageItems.forEach((n) => seenIds.current.add(n.id));
          primed.current = true;
          return;
        }

        const fresh = messageItems.filter((n) => !seenIds.current.has(n.id));
        fresh.forEach((n) => {
          seenIds.current.add(n.id);
          const truncatedContent = (n.message || '').length > 50
            ? `${n.message.substring(0, 50)}...`
            : n.message;

          playNotificationSound();
          showBrowserNotification(n.title || 'New message', truncatedContent);

          const messagesPath = role === 'employer' ? '/employer/messages' : '/worker/messages';
          toast.info(n.title || 'New message', {
            description: truncatedContent,
            duration: 5000,
            action: {
              label: 'View',
              onClick: () => {
                window.location.href = messagesPath;
              },
            },
          });
        });
      } catch (error) {
        console.error('Error polling message notifications:', getApiErrorMessage(error));
      }
    };

    poll();
    const interval = window.setInterval(poll, 20000);
    return () => window.clearInterval(interval);
  }, [user, role, playNotificationSound, showBrowserNotification]);
};

export const useRequestNotificationPermission = () => {
  const requestPermission = useCallback(async () => {
    if (!('Notification' in window)) {
      return 'unsupported';
    }

    if (Notification.permission === 'granted') {
      return 'granted';
    }

    if (Notification.permission === 'denied') {
      return 'denied';
    }

    const permission = await Notification.requestPermission();
    return permission;
  }, []);

  return { requestPermission, currentPermission: typeof Notification !== 'undefined' ? Notification.permission : 'unsupported' };
};
