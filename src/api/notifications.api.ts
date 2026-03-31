import { apiClient } from './client';
import type { AppNotification } from '../types/notification';

export async function getMyNotifications(): Promise<AppNotification[]> {
  const { data } = await apiClient.get('/notifications');
  return data as AppNotification[];
}

export async function markNotificationAsRead(id: string): Promise<void> {
  await apiClient.patch(`/notifications/${id}/read`);
}

export async function markAllNotificationsAsRead(): Promise<void> {
  await apiClient.patch('/notifications/read-all');
}
