import { supabase } from "@/integrations/supabase/client";
import type { AppNotification } from "./notificationTypes";

/**
 * Load only unread notifications belonging to the signed-in user.
 * Read notifications remain stored in the database.
 */
export async function listNotifications(
  userId: string,
  limit = 50
): Promise<AppNotification[]> {
  const { data, error } = await supabase
    .from("notifications")
    .select("*")
    .eq("recipient_id", userId)
    .eq("is_read", false)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) {
    throw new Error(`Could not load notifications: ${error.message}`);
  }

  return (data ?? []) as AppNotification[];
}

/**
 * Get the number of unread notifications.
 */
export async function getUnreadCount(
  userId: string
): Promise<number> {
  const { count, error } = await supabase
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .eq("recipient_id", userId)
    .eq("is_read", false);

  if (error) {
    throw new Error(`Could not count notifications: ${error.message}`);
  }

  return count ?? 0;
}

/**
 * Mark one notification as read.
 */
export async function markNotificationAsRead(
  notificationId: string,
  userId: string
): Promise<void> {
  const { error } = await supabase
    .from("notifications")
    .update({ is_read: true })
    .eq("id", notificationId)
    .eq("recipient_id", userId)
    .eq("is_read", false);

  if (error) {
    throw new Error(`Could not update notification: ${error.message}`);
  }
}

/**
 * Mark all unread notifications as read.
 */
export async function markAllNotificationsAsRead(
  userId: string
): Promise<void> {
  const { error } = await supabase
    .from("notifications")
    .update({ is_read: true })
    .eq("recipient_id", userId)
    .eq("is_read", false);

  if (error) {
    throw new Error(`Could not update notifications: ${error.message}`);
  }
}

/**
 * Listen for new notifications belonging to one user.
 */
export function subscribeToNotifications(
  userId: string,
  onNotification: (notification: AppNotification) => void
): () => void {
  const channel = supabase
    .channel(`notifications-${userId}`)
    .on(
      "postgres_changes",
      {
        event: "INSERT",
        schema: "public",
        table: "notifications",
        filter: `recipient_id=eq.${userId}`,
      },
      (payload) => {
        const notification = payload.new as AppNotification;

        // Only display unread notifications.
        if (!notification.is_read) {
          onNotification(notification);
        }
      }
    )
    .subscribe();

  return () => {
    void supabase.removeChannel(channel);
  };
}
