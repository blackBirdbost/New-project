import { useCallback, useEffect, useState } from "react";
import type { AppNotification } from "./notificationTypes";
import {
  getUnreadCount,
  listNotifications,
  markAllNotificationsAsRead,
  markNotificationAsRead,
  subscribeToNotifications,
} from "./notificationService";

export function useNotifications(userId: string | undefined) {
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /**
   * Load unread notifications and unread count.
   */
  const refresh = useCallback(async () => {
    if (!userId) {
      setNotifications([]);
      setUnreadCount(0);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const [items, count] = await Promise.all([
        listNotifications(userId),
        getUnreadCount(userId),
      ]);

      setNotifications(items.filter((item) => !item.is_read));
      setUnreadCount(count);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not load notifications."
      );
    } finally {
      setLoading(false);
    }
  }, [userId]);

  /**
   * Mark one notification as read.
   * Remove it from the bell after the database update succeeds.
   */
  const markAsRead = useCallback(
    async (notificationId: string) => {
      if (!userId) return;

      const notificationExists = notifications.some(
        (item) =>
          item.id === notificationId && !item.is_read
      );

      if (!notificationExists) return;

      try {
        await markNotificationAsRead(notificationId, userId);

        setNotifications((current) =>
          current.filter((item) => item.id !== notificationId)
        );

        setUnreadCount((count) => Math.max(0, count - 1));
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Could not mark notification as read."
        );

        throw err;
      }
    },
    [userId, notifications]
  );

  /**
   * Mark all notifications as read.
   * Clear the active notification list.
   */
  const markAllAsRead = useCallback(async () => {
    if (!userId) return;

    try {
      await markAllNotificationsAsRead(userId);

      setNotifications([]);
      setUnreadCount(0);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not mark notifications as read."
      );

      throw err;
    }
  }, [userId]);

  /**
   * Load notifications and subscribe to realtime updates.
   */
  useEffect(() => {
    if (!userId) {
      setNotifications([]);
      setUnreadCount(0);
      return;
    }

    void refresh();

    const unsubscribe = subscribeToNotifications(
      userId,
      (notification) => {
        setNotifications((current) => {
          // Prevent duplicate entries.
          if (current.some((item) => item.id === notification.id)) {
            return current;
          }

          return [notification, ...current].slice(0, 50);
        });

        if (!notification.is_read) {
          setUnreadCount((count) => count + 1);
        }
      }
    );

    return unsubscribe;
  }, [userId, refresh]);

  return {
    notifications,
    unreadCount,
    loading,
    error,
    refresh,
    markAsRead,
    markAllAsRead,
  };
}
