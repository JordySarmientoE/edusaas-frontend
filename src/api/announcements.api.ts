import { apiClient } from './client';
import type {
  Announcement,
  AnnouncementComment,
  PaginatedResult,
  ParentAnnouncement,
  StudentAnnouncement
} from '../types/domain';

function buildAnnouncementFormData(payload: {
  classId?: string;
  title?: string;
  message?: string;
  type?: 'announcement' | 'reminder' | 'material' | 'link';
  linkUrl?: string | null;
  files?: File[];
  keepAttachmentKeys?: string[];
}) {
  const formData = new FormData();

  if (payload.classId !== undefined) formData.append('classId', payload.classId);
  if (payload.title !== undefined) formData.append('title', payload.title);
  if (payload.message !== undefined) formData.append('message', payload.message);
  if (payload.type !== undefined) formData.append('type', payload.type);
  if (payload.linkUrl !== undefined) formData.append('linkUrl', payload.linkUrl ?? '');
  payload.files?.forEach((file) => formData.append('files', file));
  if (payload.keepAttachmentKeys !== undefined) {
    if (payload.keepAttachmentKeys.length === 0) {
      formData.append('keepAttachmentKeys', '');
    } else {
      payload.keepAttachmentKeys.forEach((key) => formData.append('keepAttachmentKeys', key));
    }
  }

  return formData;
}

export async function getAnnouncementsByClass(
  classId: string,
  params?: { page?: number; limit?: number }
): Promise<PaginatedResult<Announcement>> {
  const { data } = await apiClient.get(`/announcements/class/${classId}`, { params });
  return data as PaginatedResult<Announcement>;
}

export async function getMyAnnouncements(): Promise<StudentAnnouncement[]> {
  const { data } = await apiClient.get('/my/announcements');
  return data as StudentAnnouncement[];
}

export async function getChildrenAnnouncements(): Promise<ParentAnnouncement[]> {
  const { data } = await apiClient.get('/my/children/announcements');
  return data as ParentAnnouncement[];
}

export async function createAnnouncement(payload: {
  classId: string;
  title: string;
  message: string;
  type: 'announcement' | 'reminder' | 'material' | 'link';
  linkUrl?: string | null;
  files?: File[];
}): Promise<Announcement> {
  const { data } = await apiClient.post('/announcements', buildAnnouncementFormData(payload));
  return data as Announcement;
}

export async function updateAnnouncement(
  announcementId: string,
  payload: {
    classId?: string;
    title?: string;
    message?: string;
    type?: 'announcement' | 'reminder' | 'material' | 'link';
    linkUrl?: string | null;
    files?: File[];
    keepAttachmentKeys?: string[];
  }
): Promise<Announcement> {
  const { data } = await apiClient.patch(`/announcements/${announcementId}`, buildAnnouncementFormData(payload));
  return data as Announcement;
}

export async function deleteAnnouncement(announcementId: string): Promise<void> {
  await apiClient.delete(`/announcements/${announcementId}`);
}

export async function getAnnouncementComments(announcementId: string): Promise<AnnouncementComment[]> {
  const { data } = await apiClient.get(`/announcements/${announcementId}/comments`);
  return data as AnnouncementComment[];
}

export async function createAnnouncementComment(
  announcementId: string,
  payload: { message: string }
): Promise<AnnouncementComment> {
  const { data } = await apiClient.post(`/announcements/${announcementId}/comments`, payload);
  return data as AnnouncementComment;
}

export async function updateAnnouncementComment(
  commentId: string,
  payload: { message: string }
): Promise<AnnouncementComment> {
  const { data } = await apiClient.patch(`/announcements/comments/${commentId}`, payload);
  return data as AnnouncementComment;
}

export async function deleteAnnouncementComment(commentId: string): Promise<void> {
  await apiClient.delete(`/announcements/comments/${commentId}`);
}
