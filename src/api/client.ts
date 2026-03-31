import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000/api';
const API_ORIGIN = API_URL.replace(/\/api\/?$/, '');

type AuthTokens = {
  accessToken: string | null;
  refreshToken: string | null;
};

let tokens: AuthTokens = {
  accessToken: null,
  refreshToken: null
};
let refreshPromise: Promise<string | null> | null = null;
let onTokensRefresh: ((nextTokens: { accessToken: string; refreshToken: string }) => void) | null = null;
let onUnauthorized: (() => void | Promise<void>) | null = null;

export const apiClient = axios.create({
  baseURL: API_URL
});

apiClient.interceptors.request.use((config) => {
  if (tokens.accessToken) {
    config.headers.Authorization = `Bearer ${tokens.accessToken}`;
  }

  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config as { _retry?: boolean; headers: Record<string, string>; url?: string };

    if (error.response?.status !== 401 || originalRequest?._retry) {
      return Promise.reject(error);
    }

    if (originalRequest?.url?.includes('/auth/login') || originalRequest?.url?.includes('/auth/refresh')) {
      return Promise.reject(error);
    }

    if (!tokens.refreshToken) {
      await onUnauthorized?.();
      return Promise.reject(error);
    }

    originalRequest._retry = true;

    refreshPromise ??= axios
      .post(`${API_URL}/auth/refresh`, {
        refreshToken: tokens.refreshToken
      })
      .then(({ data }) => {
        const nextTokens = data as { accessToken: string; refreshToken: string };
        setAuthTokens(nextTokens);
        onTokensRefresh?.(nextTokens);
        return nextTokens.accessToken;
      })
      .catch(async () => {
        clearAuthTokens();
        await onUnauthorized?.();
        return null;
      })
      .finally(() => {
        refreshPromise = null;
      });

    const nextAccessToken = await refreshPromise;
    if (!nextAccessToken) {
      return Promise.reject(error);
    }

    originalRequest.headers.Authorization = `Bearer ${nextAccessToken}`;
    return apiClient(originalRequest);
  }
);

export function configureAuthClient(options: {
  onTokensRefresh?: (nextTokens: { accessToken: string; refreshToken: string }) => void;
  onUnauthorized?: () => void | Promise<void>;
}) {
  onTokensRefresh = options.onTokensRefresh ?? null;
  onUnauthorized = options.onUnauthorized ?? null;
}

export function setAuthTokens(nextTokens: { accessToken: string; refreshToken: string }) {
  tokens = {
    accessToken: nextTokens.accessToken,
    refreshToken: nextTokens.refreshToken
  };
}

export function clearAuthTokens() {
  tokens = {
    accessToken: null,
    refreshToken: null
  };
}

export function resolveBackendAssetUrl(url: string | null | undefined) {
  if (!url) {
    return null;
  }

  if (/^https?:\/\//i.test(url)) {
    return url;
  }

  return `${API_ORIGIN}${url.startsWith('/') ? url : `/${url}`}`;
}
