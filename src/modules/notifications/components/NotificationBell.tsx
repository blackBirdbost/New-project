import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Bell, CheckCheck, Loader2 } from "lucide-react";
import { useAuth } from "@/modules/authentication/AuthContext";
import { useNotifications } from "../useNotifications";

export default function NotificationBell() {
  const { session } = useAuth();
  const userId = session?.user.id;
  const navigate = useNavigate();

  const {
    notifications,
    unreadCount,
    loading,
    error,
    markAsRead,
    markAllAsRead,
  } = useNotifications(userId);

  const [isOpen, setIsOpen] = useState(false);

  async function handleNotificationClick(
    notificationId: string,
    targetUrl: string | null,
    isRead: boolean
  ) {
    try {
      if (!isRead) {
        await markAsRead(notificationId);
      }

      setIsOpen(false);

      if (targetUrl) {
        if (targetUrl.startsWith("/")) {
          navigate(targetUrl);
        } else {
          window.location.assign(targetUrl);
        }
      }
    } catch {
      // The hook already stores the error.
    }
  }

  async function handleMarkAllAsRead() {
    try {
      await markAllAsRead();
    } catch {
      // The hook already stores the error.
    }
  }

  if (!userId) return null;

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        aria-label={`Notifications, ${unreadCount} unread`}
        aria-expanded={isOpen}
        className="relative flex h-10 w-10 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-700 transition hover:bg-gray-100"
      >
        <Bell size={20} />

        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <>
          <button
            type="button"
            aria-label="Close notifications"
            className="fixed inset-0 z-40 cursor-default"
            onClick={() => setIsOpen(false)}
          />

          <div className="absolute right-0 z-50 mt-3 w-[min(360px,calc(100vw-24px))] overflow-hidden rounded-xl border border-gray-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3">
              <div>
                <h2 className="text-sm font-bold text-gray-900">
                  Notifications
                </h2>
                <p className="text-xs text-gray-500">
                  {unreadCount} unread
                </p>
              </div>

              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={handleMarkAllAsRead}
                  className="flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-800"
                >
                  <CheckCheck size={15} />
                  Mark all read
                </button>
              )}
            </div>

            <div className="max-h-[400px] overflow-y-auto">
              {loading && notifications.length === 0 ? (
                <div className="flex items-center justify-center gap-2 p-8 text-sm text-gray-500">
                  <Loader2 size={18} className="animate-spin" />
                  Loading notifications...
                </div>
              ) : error && notifications.length === 0 ? (
                <p className="p-6 text-center text-sm text-red-600">
                  {error}
                </p>
              ) : notifications.length === 0 ? (
                <div className="p-8 text-center">
                  <Bell
                    size={28}
                    className="mx-auto mb-2 text-gray-300"
                  />
                  <p className="text-sm font-medium text-gray-700">
                    No notifications yet
                  </p>
                  <p className="mt-1 text-xs text-gray-500">
                    New updates will appear here.
                  </p>
                </div>
              ) : (
                notifications.map((notification) => (
                  <button
                    key={notification.id}
                    type="button"
                    onClick={() =>
                      handleNotificationClick(
                        notification.id,
                        notification.target_url,
                        notification.is_read
                      )
                    }
                    className={`flex w-full gap-3 border-b border-gray-100 px-4 py-3 text-left transition hover:bg-gray-50 ${
                      notification.is_read
                        ? "bg-white"
                        : "bg-blue-50/60"
                    }`}
                  >
                    <span
                      className={`mt-1 h-2 w-2 shrink-0 rounded-full ${
                        notification.is_read
                          ? "bg-transparent"
                          : "bg-blue-600"
                      }`}
                    />

                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold text-gray-900">
                        {notification.title}
                      </span>

                      <span className="mt-1 block text-xs leading-5 text-gray-600">
                        {notification.message}
                      </span>

                      <span className="mt-2 block text-[11px] text-gray-400">
                        {new Date(
                          notification.created_at
                        ).toLocaleString()}
                      </span>
                    </span>
                  </button>
                ))
              )}
            </div>

            <div className="border-t border-gray-100 px-4 py-2">
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="w-full rounded-lg py-2 text-xs font-semibold text-gray-500 hover:bg-gray-100"
              >
                Close
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
