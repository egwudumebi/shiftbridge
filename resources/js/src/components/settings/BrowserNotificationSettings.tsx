import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Bell, BellOff, Check, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';

export const BrowserNotificationSettings = () => {
  const [permission, setPermission] = useState<NotificationPermission | 'unsupported'>('default');

  useEffect(() => {
    if ('Notification' in window) {
      setPermission(Notification.permission);
    } else {
      setPermission('unsupported');
    }
  }, []);

  const requestPermission = async () => {
    if (!('Notification' in window)) {
      toast.error('Browser notifications are not supported in your browser');
      return;
    }

    try {
      const result = await Notification.requestPermission();
      setPermission(result);
      
      if (result === 'granted') {
        toast.success('Browser notifications enabled!');
        // Show a test notification
        new Notification('Notifications Enabled', {
          body: 'You will now receive message alerts here.',
          icon: '/favicon.png',
        });
      } else if (result === 'denied') {
        toast.error('Notifications blocked. Please enable them in your browser settings.');
      }
    } catch (error) {
      console.error('Error requesting notification permission:', error);
      toast.error('Failed to request notification permission');
    }
  };

  const getStatusContent = () => {
    switch (permission) {
      case 'granted':
        return {
          icon: <Check className="h-4 w-4 text-success" />,
          text: 'Enabled',
          description: 'You will receive browser notifications for new messages',
          buttonText: null,
        };
      case 'denied':
        return {
          icon: <BellOff className="h-4 w-4 text-destructive" />,
          text: 'Blocked',
          description: 'Enable notifications in your browser settings to receive alerts',
          buttonText: 'Check Browser Settings',
        };
      case 'unsupported':
        return {
          icon: <AlertCircle className="h-4 w-4 text-muted-foreground" />,
          text: 'Not Supported',
          description: 'Your browser does not support notifications',
          buttonText: null,
        };
      default:
        return {
          icon: <Bell className="h-4 w-4 text-muted-foreground" />,
          text: 'Not Enabled',
          description: 'Get notified when you receive new messages',
          buttonText: 'Enable Notifications',
        };
    }
  };

  const status = getStatusContent();

  return (
    <div className="flex items-center justify-between">
      <div className="space-y-0.5">
        <div className="flex items-center gap-2">
          {status.icon}
          <Label>Browser Notifications</Label>
          <span className="text-xs text-muted-foreground">({status.text})</span>
        </div>
        <p className="text-sm text-muted-foreground">
          {status.description}
        </p>
      </div>
      {status.buttonText && (
        <Button 
          variant="outline" 
          size="sm"
          onClick={permission === 'denied' ? undefined : requestPermission}
          disabled={permission === 'denied'}
        >
          {status.buttonText}
        </Button>
      )}
    </div>
  );
};
