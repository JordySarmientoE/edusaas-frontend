import { apiClient } from './client';
import type { IssuedDocument } from '../types/domain';

export async function getStudentDocumentHistory(studentId: string): Promise<IssuedDocument[]> {
  const { data } = await apiClient.get(`/documents/student/${studentId}/history`);
  return data as IssuedDocument[];
}
