import { apiClient } from './client';
import type { GradeClassSummary, GradeRecord, GradeSummaryConfig, ParentGradeSummary } from '../types/domain';

export async function getGradesByClass(classId: string): Promise<GradeClassSummary> {
  const { data } = await apiClient.get(`/grades/class/${classId}`);
  return data as GradeClassSummary;
}

export async function getMyGrades(cycleId: string): Promise<GradeClassSummary[]> {
  const { data } = await apiClient.get(`/my/grades/${cycleId}`);
  return data as GradeClassSummary[];
}

export async function getChildrenGrades(): Promise<ParentGradeSummary[]> {
  const { data } = await apiClient.get('/my/children/grades');
  return data as ParentGradeSummary[];
}

export async function registerGrade(payload: {
  classId: string;
  studentId: string;
  cycleId: string;
  evaluationName: string;
  rawScore: number;
}): Promise<GradeRecord> {
  const { data } = await apiClient.post('/grades', payload);
  return data as GradeRecord;
}

export async function getClassGradeConfig(classId: string): Promise<GradeSummaryConfig> {
  const { data } = await apiClient.get(`/grades/class/${classId}/config`);
  return data as GradeSummaryConfig;
}

export async function updateClassGradeConfig(
  classId: string,
  payload: {
    examsWeight: number;
    participationsWeight: number;
    tasksWeight: number;
    passingScore: number;
    minimumAttendancePercentage: number;
  }
): Promise<GradeSummaryConfig> {
  const { data } = await apiClient.patch(`/grades/class/${classId}/config`, payload);
  return data as GradeSummaryConfig;
}

export async function closeClassGrades(classId: string): Promise<void> {
  await apiClient.patch(`/grades/class/${classId}/close`);
}

export async function reopenClassGrades(classId: string): Promise<void> {
  await apiClient.patch(`/grades/class/${classId}/reopen`);
}
