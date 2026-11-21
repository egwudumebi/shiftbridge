import { useEffect } from 'react';
import { useMessageNotifications } from '@/hooks/useMessageNotifications';

/**
 * This component listens for new messages and shows toast notifications.
 * It should be placed high in the component tree to work across all pages.
 * The hook itself handles the case when user is not logged in.
 */
export const MessageNotificationListener = () => {
  useMessageNotifications();
  return null;
};
