import { apiClient } from './client';
import type {
  ReportAttendanceKpi,
  ReportDisciplineKpi,
  ReportGradesKpi,
  ReportPendingTasksKpi
} from '../types/domain';

export async function getAttendanceKpi(cycleId: string): Promise<ReportAttendanceKpi> {
  const { data } = await apiClient.get(`/reports/kpis/attendance/${cycleId}`);
  return data as ReportAttendanceKpi;
}

export async function getGradesKpi(cycleId: string): Promise<ReportGradesKpi> {
  const { data } = await apiClient.get(`/reports/kpis/grades/${cycleId}`);
  return data as ReportGradesKpi;
}

export async function getPendingTasksKpi(): Promise<ReportPendingTasksKpi> {
  const { data } = await apiClient.get('/reports/kpis/tasks/pending');
  return data as ReportPendingTasksKpi;
}

export async function getDisciplineKpi(cycleId: string): Promise<ReportDisciplineKpi> {
  const { data } = await apiClient.get(`/reports/kpis/discipline/${cycleId}`);
  return data as ReportDisciplineKpi;
}

export async function exportReport(
  entity:
    | 'users'
    | 'classes'
    | 'enrollments'
    | 'attendance'
    | 'grades'
    | 'tasks'
    | 'incidents'
    | 'documents',
  payload: {
    entity:
      | 'users'
      | 'classes'
      | 'enrollments'
      | 'attendance'
      | 'grades'
      | 'tasks'
      | 'incidents'
      | 'documents';
    cycleId?: string;
    from?: string;
    to?: string;
  }
): Promise<{ entity: string; format: string; contentBase64: string }> {
  const endpoint = '/reports/export/excel';
  const { data } = await apiClient.post(endpoint, payload);
  return data as { entity: string; format: string; contentBase64: string };
}

export async function exportGradesControlPdf(payload: {
  classId: string;
  cycleId?: string;
}): Promise<{ entity: string; format: string; contentBase64: string }> {
  const { data } = await apiClient.post('/reports/export/grades-control-pdf', payload);
  return data as { entity: string; format: string; contentBase64: string };
}

export async function exportMyReportCardPdf(payload: {
  cycleId: string;
}): Promise<{ entity: string; format: string; contentBase64: string }> {
  const { data } = await apiClient.post('/reports/export/my-report-card-pdf', payload);
  return data as { entity: string; format: string; contentBase64: string };
}

export async function exportChildReportCardPdf(payload: {
  cycleId: string;
  studentId: string;
}): Promise<{ entity: string; format: string; contentBase64: string }> {
  const { data } = await apiClient.post('/reports/export/child-report-card-pdf', payload);
  return data as { entity: string; format: string; contentBase64: string };
}
