import { apiClient } from './client';
import type { Enrollment, PaginatedResult } from '../types/domain';

export async function getEnrollments(params?: {
  status?: 'pending' | 'accepted' | 'rejected';
  cycleId?: string;
  sectionId?: string;
  search?: string;
  page?: number;
  limit?: number;
}): Promise<PaginatedResult<Enrollment>> {
  const { data } = await apiClient.get('/enrollments', { params });
  return data as PaginatedResult<Enrollment>;
}

export async function createEnrollment(payload: {
  cycleId: string;
  sectionId: string;
  email: string;
}): Promise<Enrollment> {
  const { data } = await apiClient.post('/enrollments', payload);
  return data as Enrollment;
}

export async function updateEnrollmentStatus(
  id: string,
  status: 'pending' | 'accepted' | 'rejected'
): Promise<Enrollment> {
  const { data } = await apiClient.patch(`/enrollments/${id}/status`, { status });
  return data as Enrollment;
}
