import { apiClient } from './client';
import type { AuditLogEntry, PaginatedResult } from '../types/domain';

export async function getAuditLogs(params?: {
  page?: number;
  limit?: number;
  action?: string;
  entityType?: string;
  userId?: string;
}): Promise<PaginatedResult<AuditLogEntry>> {
  const { data } = await apiClient.get('/audit-logs', { params });
  return data as PaginatedResult<AuditLogEntry>;
}
