import { apiClient } from './client';
import type { PaginatedResult, Schedule, SchoolClass, User } from '../types/domain';

export async function getClasses(params?: {
  cycleId?: string;
  gradeId?: string;
  sectionId?: string;
  courseId?: string;
  search?: string;
  page?: number;
  limit?: number;
}): Promise<PaginatedResult<SchoolClass>> {
  const { data } = await apiClient.get('/classes', { params });
  return data as PaginatedResult<SchoolClass>;
}

export async function getMyClasses(): Promise<SchoolClass[]> {
  const { data } = await apiClient.get('/classes/my');
  return data as SchoolClass[];
}

export async function createClass(payload: {
  cycleId: string;
  gradeId: string;
  sectionId: string;
  courseId: string;
  name?: string;
  subject?: string;
  displayName?: string;
}): Promise<SchoolClass> {
  const { data } = await apiClient.post('/classes', payload);
  return data as SchoolClass;
}

export async function assignTeacher(classId: string, teacherId: string): Promise<void> {
  await apiClient.patch(`/classes/${classId}/teacher`, { teacherId });
}

export async function setSchedule(
  classId: string,
  payload: { dayOfWeek: string; startTime: string; endTime: string; room?: string }
): Promise<Schedule> {
  const { data } = await apiClient.post(`/classes/${classId}/schedules`, payload);
  return data as Schedule;
}

export async function getClassSchedules(classId: string): Promise<Schedule[]> {
  const { data } = await apiClient.get(`/classes/${classId}/schedules`);
  return data as Schedule[];
}

export async function getClassStudents(classId: string): Promise<User[]> {
  const { data } = await apiClient.get(`/classes/${classId}/students`);
  return data as User[];
}

export async function updateSchedule(
  scheduleId: string,
  payload: { dayOfWeek: string; startTime: string; endTime: string; room?: string }
): Promise<Schedule> {
  const { data } = await apiClient.patch(`/classes/schedules/${scheduleId}`, payload);
  return data as Schedule;
}

export async function deleteSchedule(scheduleId: string): Promise<void> {
  await apiClient.delete(`/classes/schedules/${scheduleId}`);
}

export async function getTeacherSchedule(teacherId: string): Promise<SchoolClass[]> {
  const { data } = await apiClient.get(`/classes/teacher/${teacherId}/schedule`);
  return data as SchoolClass[];
}
