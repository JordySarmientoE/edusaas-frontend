import { apiClient } from './client';
import type { AttendanceRecord } from '../types/domain';

export async function getAttendanceByClass(
  classId: string,
  params?: { from?: string; to?: string }
): Promise<AttendanceRecord[]> {
  const { data } = await apiClient.get(`/attendance/class/${classId}`, { params });
  return data as AttendanceRecord[];
}

export async function getAttendanceByStudent(studentId: string): Promise<AttendanceRecord[]> {
  const { data } = await apiClient.get(`/attendance/student/${studentId}`);
  return data as AttendanceRecord[];
}

export async function getMyAttendance(): Promise<AttendanceRecord[]> {
  const { data } = await apiClient.get('/my/attendance');
  return data as AttendanceRecord[];
}

export async function getChildrenAttendance(): Promise<AttendanceRecord[]> {
  const { data } = await apiClient.get('/my/children/attendance');
  return data as AttendanceRecord[];
}

export async function takeAttendance(payload: {
  classId: string;
  attendanceDate: string;
  records: Array<{ studentId: string; status: 'present' | 'absent' | 'late'; remarks?: string }>;
}): Promise<AttendanceRecord[]> {
  const { data } = await apiClient.post('/attendance', payload);
  return data as AttendanceRecord[];
}
