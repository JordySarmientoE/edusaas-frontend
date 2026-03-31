import { apiClient } from './client';
import type { Incident } from '../types/domain';

export async function getIncidentsByStudent(studentId: string): Promise<Incident[]> {
  const { data } = await apiClient.get(`/incidents/student/${studentId}`);
  return data as Incident[];
}

export async function createIncident(payload: {
  studentId: string;
  severity: 'minor' | 'moderate' | 'severe';
  description: string;
}): Promise<Incident> {
  const { data } = await apiClient.post('/incidents', payload);
  return data as Incident;
}

export async function updateIncident(
  incidentId: string,
  payload: {
    severity?: 'minor' | 'moderate' | 'severe';
    description?: string;
  }
): Promise<Incident> {
  const { data } = await apiClient.patch(`/incidents/${incidentId}`, payload);
  return data as Incident;
}

export async function deleteIncident(incidentId: string): Promise<void> {
  await apiClient.delete(`/incidents/${incidentId}`);
}
