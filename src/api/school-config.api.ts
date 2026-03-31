import { apiClient } from './client';
import type { AuthUser } from '../types/auth';
import type { SchoolThemeConfig } from '../types/theme';
import type { SchoolConfig } from '../types/domain';

type RawSchoolConfig = {
  logoUrl: string | null;
  primaryColor: string;
  secondaryColor: string;
  principalName: string | null;
  gradingScale: 'numeric_20' | 'numeric_10' | 'literal';
  schoolRules: string;
};

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000/api';
const API_ORIGIN = API_URL.replace(/\/api\/?$/, '');

function resolveAssetUrl(path: string | null | undefined): string | null {
  if (!path) {
    return null;
  }

  if (/^https?:\/\//.test(path)) {
    return path;
  }

  return `${API_ORIGIN}${path.startsWith('/') ? path : `/${path}`}`;
}

export async function getThemeForUser(user: AuthUser): Promise<SchoolThemeConfig> {
  if (!user.schoolId) {
    return {
      schoolName: 'EduSaaS',
      primaryColor: '28 126 214',
      secondaryColor: '14 165 233',
      logoUrl: null,
      principalName: null
    };
  }

  const endpoint =
    user.role === 'school_admin' ? '/school-config' : `/schools/${user.schoolId}/config`;

  const { data } = await apiClient.get(endpoint);
  const config = data as RawSchoolConfig;

  return {
    schoolName: user.schoolName ?? 'Campus activo',
    primaryColor: config.primaryColor,
    secondaryColor: config.secondaryColor,
    logoUrl: resolveAssetUrl(config.logoUrl),
    principalName: config.principalName
  };
}

export async function getSchoolConfig(): Promise<SchoolConfig> {
  const { data } = await apiClient.get('/school-config');
  const config = data as RawSchoolConfig & { id: string; schoolId: string };

  return {
    id: config.id,
    schoolId: config.schoolId,
    logoUrl: resolveAssetUrl(config.logoUrl),
    primaryColor: config.primaryColor,
    secondaryColor: config.secondaryColor,
    principalName: config.principalName,
    gradingScale: config.gradingScale,
    schoolRules: config.schoolRules
  };
}

export async function updateSchoolConfig(payload: {
  primaryColor?: string;
  secondaryColor?: string;
  principalName?: string;
  gradingScale?: 'numeric_20' | 'numeric_10' | 'literal';
  schoolRules?: string;
}): Promise<SchoolConfig> {
  const { data } = await apiClient.patch('/school-config', payload);
  const config = data as RawSchoolConfig & { id: string; schoolId: string };

  return {
    id: config.id,
    schoolId: config.schoolId,
    logoUrl: resolveAssetUrl(config.logoUrl),
    primaryColor: config.primaryColor,
    secondaryColor: config.secondaryColor,
    principalName: config.principalName,
    gradingScale: config.gradingScale,
    schoolRules: config.schoolRules
  };
}

export async function uploadSchoolLogo(file: File): Promise<{ logoUrl: string }> {
  const formData = new FormData();
  formData.append('file', file);

  const { data } = await apiClient.post('/school-config/logo', formData);
  const result = data as { logoUrl: string | null };

  return {
    logoUrl: resolveAssetUrl(result.logoUrl) ?? ''
  };
}
