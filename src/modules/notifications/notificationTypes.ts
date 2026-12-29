
export type NotificationType =
  | "general"
  | "announcement"
  | "material"
  | "question"
  | "examination"
  | "result"
  | "certificate"
  | "registration";

export interface AppNotification {
  id: string;
  recipient_id: string;
  title: string;
  message: string;
  type: NotificationType;
  target_url: string | null;
  reference_id: string | null;
  is_read: boolean;
  created_at: string;
}

export interface NotificationCounts {
  total: number;
  unread: number;
}
