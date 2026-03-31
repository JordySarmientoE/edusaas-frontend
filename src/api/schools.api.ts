import { apiClient } from './client';
import type { PaginatedResult, School, SchoolAdminSummary } from '../types/domain';

export async function getSchools(params?: {
  search?: string;
  page?: number;
  limit?: number;
}): Promise<PaginatedResult<School>> {
  const { data } = await apiClient.get('/schools', {
    params
  });
  return data as PaginatedResult<School>;
}

export async function createSchool(payload: {
  name: string;
  slug: string;
  contactEmail?: string;
}): Promise<School> {
  const { data } = await apiClient.post('/schools', payload);
  return data as School;
}

export async function updateSchool(
  id: string,
  payload: Partial<{ name: string; slug: string; contactEmail: string; isActive: boolean }>
): Promise<School> {
  const { data } = await apiClient.patch(`/schools/${id}`, payload);
  return data as School;
}

export async function deactivateSchool(id: string): Promise<void> {
  await apiClient.delete(`/schools/${id}`);
}

export async function activateSchool(id: string): Promise<void> {
  await apiClient.patch(`/schools/${id}/activate`);
}

export async function assignSchoolAdmin(
  schoolId: string,
  payload: { email: string }
): Promise<{ type: 'membership' | 'invitation' }> {
  const { data } = await apiClient.post(`/schools/${schoolId}/admin`, payload);
  return data as { type: 'membership' | 'invitation' };
}

export async function getSchoolAdmins(schoolId: string): Promise<SchoolAdminSummary[]> {
  const { data } = await apiClient.get(`/schools/${schoolId}/admins`);
  return data as SchoolAdminSummary[];
}
