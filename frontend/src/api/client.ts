import axios, { AxiosError, AxiosHeaders, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios';
import type { GenericResponse, TokenResponse } from '../types/api';
import { ApiHttpError, extractErrorMessage } from '../utils/errors';

export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:5147'
).replace(/\/+$/, '');

export const AUTH_STORAGE_KEY = 'skillswap.auth';

export interface StoredAuth {
  email: string;
  accessToken: string;
  refreshToken: string;
}

type AuthStorageListener = (auth: StoredAuth | null) => void;
const listeners = new Set<AuthStorageListener>();

export function getStoredAuth(): StoredAuth | null {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredAuth>;
    if (
      typeof parsed.email === 'string' &&
      typeof parsed.accessToken === 'string' &&
      typeof parsed.refreshToken === 'string' &&
      parsed.accessToken.length > 0
    ) {
      return {
        email: parsed.email,
        accessToken: parsed.accessToken,
        refreshToken: parsed.refreshToken,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function setStoredAuth(auth: StoredAuth): void {
  try {
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(auth));
  } catch {
    // storage unavailable
  }
  listeners.forEach((fn) => fn(auth));
}

export function clearStoredAuth(): void {
  try {
    localStorage.removeItem(AUTH_STORAGE_KEY);
  } catch {
    // storage unavailable
  }
  listeners.forEach((fn) => fn(null));
}

export function subscribeAuthStorage(listener: AuthStorageListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

interface RetryableRequestConfig extends InternalAxiosRequestConfig {
  _retried?: boolean;
}

const AUTH_SKIP_PATHS = ['/api/Auth/login', '/api/Auth/register', '/api/Auth/refresh'];

function isPublicAuthPath(url: string | undefined): boolean {
  if (!url) return false;
  const lower = url.toLowerCase();
  return AUTH_SKIP_PATHS.some((p) => lower.includes(p.toLowerCase()));
}

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
});

apiClient.interceptors.request.use((config) => {
  const headers = AxiosHeaders.from(config.headers);

  if (config.data instanceof FormData) {
    // Browser must set multipart/form-data with boundary automatically
    headers.delete('Content-Type');
  } else if (config.data !== undefined && config.data !== null && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  if (!isPublicAuthPath(config.url)) {
    const stored = getStoredAuth();
    if (stored?.accessToken) {
      headers.set('Authorization', `Bearer ${stored.accessToken}`);
    }
  }

  config.headers = headers;
  return config;
});

let refreshPromise: Promise<TokenResponse | null> | null = null;

async function performSingleFlightRefresh(): Promise<TokenResponse | null> {
  if (refreshPromise) return refreshPromise;

  const stored = getStoredAuth();
  if (!stored?.email || !stored?.refreshToken) {
    clearStoredAuth();
    return null;
  }

  refreshPromise = (async () => {
    try {
      const response = await axios.post<GenericResponse<TokenResponse>>(
        `${API_BASE_URL}/api/Auth/refresh`,
        {
          email: stored.email,
          refreshToken: stored.refreshToken,
        },
        {
          headers: { 'Content-Type': 'application/json' },
          timeout: 15000,
        }
      );

      const envelope = response.data;
      if (envelope?.success && envelope.data?.accessToken && envelope.data?.refreshToken) {
        setStoredAuth(envelope.data);
        return envelope.data;
      }

      clearStoredAuth();
      return null;
    } catch {
      clearStoredAuth();
      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalConfig = error.config as RetryableRequestConfig | undefined;
    const status = error.response?.status;

    if (
      status === 401 &&
      originalConfig &&
      !originalConfig._retried &&
      !isPublicAuthPath(originalConfig.url)
    ) {
      const stored = getStoredAuth();
      if (stored?.refreshToken) {
        const refreshed = await performSingleFlightRefresh();
        if (refreshed?.accessToken) {
          originalConfig._retried = true;
          const headers = AxiosHeaders.from(originalConfig.headers);
          headers.set('Authorization', `Bearer ${refreshed.accessToken}`);
          if (originalConfig.data instanceof FormData) {
            headers.delete('Content-Type');
          }
          originalConfig.headers = headers;
          return apiClient(originalConfig);
        }
      } else {
        clearStoredAuth();
      }
    }

    return Promise.reject(toApiHttpError(error));
  }
);

export function toApiHttpError(err: unknown): ApiHttpError {
  if (err instanceof ApiHttpError) return err;

  if (axios.isAxiosError(err)) {
    const status = err.response?.status;
    const payload = err.response?.data;
    const isNetworkError = !err.response;
    const message = extractErrorMessage(err);
    return new ApiHttpError(message, { status, payload, isNetworkError });
  }

  return new ApiHttpError(extractErrorMessage(err));
}

export async function unwrapResponse<T>(
  request: Promise<AxiosResponse<GenericResponse<T>>>
): Promise<T> {
  try {
    const response = await request;
    const envelope = response.data;

    if (!envelope || typeof envelope !== 'object') {
      throw new ApiHttpError('Unexpected response from server.', {
        status: response.status,
        payload: envelope,
      });
    }

    if (!envelope.success) {
      throw new ApiHttpError(
        extractErrorMessage({ status: envelope.statusCode, payload: envelope }),
        {
          status: envelope.statusCode || response.status,
          payload: envelope,
        }
      );
    }

    return envelope.data as T;
  } catch (err) {
    throw toApiHttpError(err);
  }
}
