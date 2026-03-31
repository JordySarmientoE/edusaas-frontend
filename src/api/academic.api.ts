import { apiClient } from './client';
import type {
  AcademicCycle,
  AcademicGrade,
  Course,
  GradeCourseConfig,
  GradeLevel,
  Section
} from '../types/domain';

export async function getAcademicCycles(): Promise<AcademicCycle[]> {
  const { data } = await apiClient.get('/academic-cycles');
  return data as AcademicCycle[];
}

export async function createAcademicCycle(payload: {
  name: string;
  year: number;
  term?: string;
  startDate?: string;
  endDate?: string;
}): Promise<AcademicCycle> {
  const { data } = await apiClient.post('/academic-cycles', payload);
  return data as AcademicCycle;
}

export async function closeAcademicCycle(id: string): Promise<void> {
  await apiClient.patch(`/academic-cycles/${id}/close`);
}

export async function reopenAcademicCycle(id: string): Promise<void> {
  await apiClient.patch(`/academic-cycles/${id}/reopen`);
}

export async function updateAcademicCycle(
  id: string,
  payload: { name?: string; year?: number; term?: string; startDate?: string; endDate?: string; isClosed?: boolean }
): Promise<AcademicCycle> {
  const { data } = await apiClient.patch(`/academic-cycles/${id}`, payload);
  return data as AcademicCycle;
}

export async function deleteAcademicCycle(id: string): Promise<void> {
  await apiClient.delete(`/academic-cycles/${id}`);
}

export async function getAcademicGrades(): Promise<AcademicGrade[]> {
  const { data } = await apiClient.get('/academic-cycles/grades');
  return data as AcademicGrade[];
}

export async function createAcademicGrade(payload: {
  name: string;
  level: GradeLevel;
  order: number;
  description?: string;
}): Promise<AcademicGrade> {
  const { data } = await apiClient.post('/academic-cycles/grades', payload);
  return data as AcademicGrade;
}

export async function updateAcademicGrade(
  id: string,
  payload: { name?: string; level?: GradeLevel; order?: number; description?: string; isActive?: boolean }
): Promise<AcademicGrade> {
  const { data } = await apiClient.patch(`/academic-cycles/grades/${id}`, payload);
  return data as AcademicGrade;
}

export async function getCourses(): Promise<Course[]> {
  const { data } = await apiClient.get('/academic-cycles/courses');
  return data as Course[];
}

export async function createCourse(payload: {
  name: string;
  code?: string;
  area?: string;
}): Promise<Course> {
  const { data } = await apiClient.post('/academic-cycles/courses', payload);
  return data as Course;
}

export async function updateCourse(
  id: string,
  payload: { name?: string; code?: string; area?: string; isActive?: boolean }
): Promise<Course> {
  const { data } = await apiClient.patch(`/academic-cycles/courses/${id}`, payload);
  return data as Course;
}

export async function getGradeCourseConfigs(gradeId: string): Promise<GradeCourseConfig[]> {
  const { data } = await apiClient.get(`/academic-cycles/grades/${gradeId}/courses`);
  return data as GradeCourseConfig[];
}

export async function configureGradeCourse(
  gradeId: string,
  payload: { courseId: string; isRequired?: boolean; weeklyHours?: number; order?: number }
): Promise<GradeCourseConfig> {
  const { data } = await apiClient.post(`/academic-cycles/grades/${gradeId}/courses`, payload);
  return data as GradeCourseConfig;
}

export async function updateGradeCourseConfig(
  id: string,
  payload: { isRequired?: boolean; weeklyHours?: number; order?: number; isActive?: boolean }
): Promise<GradeCourseConfig> {
  const { data } = await apiClient.patch(`/academic-cycles/grade-course-configs/${id}`, payload);
  return data as GradeCourseConfig;
}

export async function getSectionsByCycle(cycleId: string, gradeId?: string): Promise<Section[]> {
  const { data } = await apiClient.get(`/academic-cycles/${cycleId}/sections`, {
    params: gradeId ? { gradeId } : undefined
  });
  return data as Section[];
}

export async function createSection(
  cycleId: string,
  payload: { gradeId: string; name: string; capacity?: number }
): Promise<Section> {
  const { data } = await apiClient.post(`/academic-cycles/${cycleId}/sections`, payload);
  return data as Section;
}

export async function updateSection(
  id: string,
  payload: { name?: string; capacity?: number; isActive?: boolean }
): Promise<Section> {
  const { data } = await apiClient.patch(`/academic-cycles/sections/${id}`, payload);
  return data as Section;
}
