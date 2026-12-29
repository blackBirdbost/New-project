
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

      setNotifications(items);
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

  const markAsRead = useCallback(
    async (notificationId: string) => {
      if (!userId) return;

      try {
        await markNotificationAsRead(notificationId, userId);

        setNotifications((current) =>
          current.map((item) =>
            item.id === notificationId
              ? { ...item, is_read: true }
              : item
          )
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
    [userId]
  );

  const markAllAsRead = useCallback(async () => {
    if (!userId) return;

    try {
      await markAllNotificationsAsRead(userId);

      setNotifications((current) =>
        current.map((item) => ({ ...item, is_read: true }))
      );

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
        setNotifications((current) => [
          notification,
          ...current.filter((item) => item.id !== notification.id),
        ]);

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
