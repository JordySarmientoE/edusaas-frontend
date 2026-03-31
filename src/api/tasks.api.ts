import { apiClient } from './client';
import type { PaginatedResult, ParentTask, StudentTask, Task, TaskGradebook, TaskSubmission } from '../types/domain';

function buildTaskFormData(payload: {
  classId?: string;
  title?: string;
  description?: string;
  taskType?: 'homework' | 'practice' | 'exam' | 'project' | 'participation' | 'other';
  submissionMode?: 'student_submission' | 'teacher_only';
  affectsGrade?: boolean;
  maxScore?: number | null;
  dueDate?: string;
  files?: File[];
  keepAttachmentKeys?: string[];
}) {
  const formData = new FormData();

  if (payload.classId !== undefined) formData.append('classId', payload.classId);
  if (payload.title !== undefined) formData.append('title', payload.title);
  if (payload.description !== undefined) formData.append('description', payload.description);
  if (payload.taskType !== undefined) formData.append('taskType', payload.taskType);
  if (payload.submissionMode !== undefined) formData.append('submissionMode', payload.submissionMode);
  if (payload.affectsGrade !== undefined) formData.append('affectsGrade', String(payload.affectsGrade));
  if (payload.maxScore !== undefined) formData.append('maxScore', payload.maxScore === null ? '' : String(payload.maxScore));
  if (payload.dueDate !== undefined) formData.append('dueDate', payload.dueDate);
  payload.files?.forEach((file) => formData.append('files', file));
  if (payload.keepAttachmentKeys !== undefined) {
    if (payload.keepAttachmentKeys.length === 0) {
      formData.append('keepAttachmentKeys', '');
    } else {
      payload.keepAttachmentKeys.forEach((key) => formData.append('keepAttachmentKeys', key));
    }
  }

  return formData;
}

export async function getTasksByClass(classId: string, params?: { page?: number; limit?: number }): Promise<PaginatedResult<Task>> {
  const { data } = await apiClient.get(`/tasks/class/${classId}`, { params });
  return data as PaginatedResult<Task>;
}

export async function getMyTasks(): Promise<StudentTask[]> {
  const { data } = await apiClient.get('/my/tasks');
  return data as StudentTask[];
}

export async function getChildrenTasks(): Promise<ParentTask[]> {
  const { data } = await apiClient.get('/my/children/tasks');
  return data as ParentTask[];
}

export async function createTask(payload: {
  classId: string;
  title: string;
  description: string;
  taskType: 'homework' | 'practice' | 'exam' | 'project' | 'participation' | 'other';
  submissionMode: 'student_submission' | 'teacher_only';
  affectsGrade: boolean;
  maxScore?: number | null;
  dueDate: string;
  files?: File[];
}): Promise<Task> {
  const { data } = await apiClient.post('/tasks', buildTaskFormData(payload));
  return data as Task;
}

export async function updateTask(
  taskId: string,
  payload: {
    title?: string;
    description?: string;
    taskType?: 'homework' | 'practice' | 'exam' | 'project' | 'participation' | 'other';
    submissionMode?: 'student_submission' | 'teacher_only';
    affectsGrade?: boolean;
    maxScore?: number | null;
    dueDate?: string;
    files?: File[];
    keepAttachmentKeys?: string[];
  }
): Promise<Task> {
  const { data } = await apiClient.patch(`/tasks/${taskId}`, buildTaskFormData(payload));
  return data as Task;
}

export async function deleteTask(taskId: string): Promise<void> {
  await apiClient.delete(`/tasks/${taskId}`);
}

export async function getTaskGradebook(taskId: string): Promise<TaskGradebook> {
  const { data } = await apiClient.get(`/tasks/${taskId}/gradebook`);
  return data as TaskGradebook;
}

export async function saveTaskGradebook(
  taskId: string,
  payload: { grades: Array<{ studentId: string; rawScore: number; feedback?: string }> }
): Promise<void> {
  await apiClient.post(`/tasks/${taskId}/gradebook`, payload);
}

export async function getMyTaskSubmission(taskId: string): Promise<TaskSubmission | null> {
  const { data } = await apiClient.get(`/tasks/${taskId}/submission/me`);
  return data as TaskSubmission | null;
}

export async function submitMyTask(
  taskId: string,
  payload: { content?: string }
): Promise<TaskSubmission> {
  const { data } = await apiClient.post(`/tasks/${taskId}/submission/me`, payload);
  return data as TaskSubmission;
}
