import { apiClient } from './client';
import type { AuthTokens, ContextSelectionResponse, LoginResponse } from '../types/auth';

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  firstName: string;
  lastName: string;
  phoneNumber?: string;
  email: string;
  password: string;
}

export async function login(payload: LoginPayload): Promise<LoginResponse> {
  const { data } = await apiClient.post('/auth/login', payload);
  return data as LoginResponse;
}

export async function register(payload: RegisterPayload): Promise<LoginResponse> {
  const { data } = await apiClient.post('/auth/register', payload);
  return data as LoginResponse;
}

export async function completeLoginContext(payload: {
  contextToken: string;
  membershipId: string;
}): Promise<ContextSelectionResponse> {
  const { data } = await apiClient.post('/auth/context', payload);
  return data as ContextSelectionResponse;
}

export async function switchContext(payload: {
  membershipId: string;
}): Promise<ContextSelectionResponse> {
  const { data } = await apiClient.post('/auth/context/switch', payload);
  return data as ContextSelectionResponse;
}

export async function refreshToken(refreshTokenValue: string): Promise<AuthTokens> {
  const { data } = await apiClient.post('/auth/refresh', {
    refreshToken: refreshTokenValue
  });
  return data as AuthTokens;
}

export async function logout(): Promise<void> {
  await apiClient.post('/auth/logout');
}
