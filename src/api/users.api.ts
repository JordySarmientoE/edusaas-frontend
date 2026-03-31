import { apiClient } from './client';
import type { AdminUserMembership, FamilyLinks, LinkedStudent, PaginatedResult, User, UserProfile } from '../types/domain';
import type { UserRole } from '../types/auth';

export type UserMembershipFilterStatus = 'pending' | 'active' | 'inactive';

export async function getUsers(params?: {
  role?: UserRole;
  search?: string;
  status?: UserMembershipFilterStatus;
  page?: number;
  limit?: number;
}): Promise<PaginatedResult<AdminUserMembership>> {
  const { data } = await apiClient.get('/users', { params });
  return data as PaginatedResult<AdminUserMembership>;
}

export async function createUser(payload: {
  firstName: string;
  lastName: string;
  phoneNumber?: string;
  email: string;
  password: string;
  role: UserRole;
}): Promise<User> {
  const { data } = await apiClient.post('/users', payload);
  return data as User;
}

export async function associateUserByEmail(payload: {
  email: string;
  role: UserRole;
  note?: string;
}): Promise<
  | { type: 'membership'; membership: { id: string; userId: string } }
  | { type: 'invitation'; invitation: { id: string } }
> {
  const { data } = await apiClient.post('/users/associate-email', payload);
  return data as
    | { type: 'membership'; membership: { id: string; userId: string } }
    | { type: 'invitation'; invitation: { id: string } };
}

export async function deactivateUser(id: string): Promise<void> {
  await apiClient.patch(`/users/${id}/deactivate`);
}

export async function activateUser(id: string): Promise<void> {
  await apiClient.patch(`/users/${id}/activate`);
}

export async function linkParentToStudent(parentId: string, studentId: string): Promise<void> {
  await apiClient.post(`/users/${parentId}/link-student/${studentId}`);
}

export async function assignStudentToClass(studentId: string, classId: string): Promise<void> {
  await apiClient.post(`/users/${studentId}/assign-class/${classId}`);
}

export async function getLinkedStudents(): Promise<LinkedStudent[]> {
  const { data } = await apiClient.get('/users/me/linked-students');
  return data as LinkedStudent[];
}

export async function getMyProfile(): Promise<UserProfile> {
  const { data } = await apiClient.get('/users/me/profile');
  return data as UserProfile;
}

export async function uploadMyAvatar(file: File): Promise<UserProfile> {
  const formData = new FormData();
  formData.append('file', file);
  const { data } = await apiClient.post('/users/me/avatar', formData, {
    headers: {
      'Content-Type': 'multipart/form-data'
    }
  });
  return data as UserProfile;
}

export async function removeMyAvatar(): Promise<UserProfile> {
  const { data } = await apiClient.delete('/users/me/avatar');
  return data as UserProfile;
}

export async function updateMyProfile(payload: {
  firstName?: string;
  lastName?: string;
  phoneNumber?: string | null;
}): Promise<UserProfile> {
  const { data } = await apiClient.patch('/users/me/profile', payload);
  return data as UserProfile;
}

export async function changeMyPassword(payload: {
  currentPassword: string;
  newPassword: string;
}): Promise<{ message: string }> {
  const { data } = await apiClient.patch('/users/me/password', payload);
  return data as { message: string };
}

export async function getMyFamilyLinks(): Promise<FamilyLinks> {
  const { data } = await apiClient.get('/users/me/family-links');
  return data as FamilyLinks;
}
