export interface AppNotification {
  id: string;
  title: string;
  message: string;
  isRead: boolean;
  type?: string | null;
  metadata?: Record<string, unknown>;
  createdAt: string;
}
