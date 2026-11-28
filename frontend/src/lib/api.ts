import { clearSession, loadSession, saveSession } from './auth-storage.ts';
import type {
  ApiError,
  ApiResponse,
  LoginPayload,
  RegisterPayload,
  StoredSession,
  TokenResponse,
  UserResponse,
} from './types.ts';

const API_BASE = (import.meta.env?.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, '') ?? '';

export class ApiRequestError extends Error {
  status: number;
  errors: ApiError[];

  constructor(message: string, status: number, errors: ApiError[] = []) {
    super(message);
    this.name = 'ApiRequestError';
    this.status = status;
    this.errors = errors;
  }
}

function extractErrorMessage(body: unknown, status: number): { message: string; errors: ApiError[] } {
  if (body && typeof body === 'object') {
    const record = body as Record<string, unknown>;

    // 1. Custom SkillSwap GenericResponse<T> envelope
    if (Array.isArray(record.errors) && record.errors.length > 0) {
      const apiErrors = (record.errors as ApiError[]).filter(
        (e) => e && typeof e.message === 'string'
      );
      if (apiErrors.length > 0) {
        return {
          message: apiErrors.map((e) => e.message).join(' '),
          errors: apiErrors,
        };
      }
    }

    // 2. ASP.NET Core ValidationProblemDetails ({ errors: { Field: ["msg"] } })
    if (record.errors && typeof record.errors === 'object' && !Array.isArray(record.errors)) {
      const fieldErrors: ApiError[] = [];
      for (const [field, messages] of Object.entries(record.errors as Record<string, unknown>)) {
        if (Array.isArray(messages)) {
          for (const msg of messages) {
            if (typeof msg === 'string') {
              fieldErrors.push({ type: field, message: msg });
            }
          }
        }
      }
      if (fieldErrors.length > 0) {
        return {
          message: fieldErrors.map((e) => e.message).join(' '),
          errors: fieldErrors,
        };
      }
    }

    if (typeof record.message === 'string' && record.message.trim()) {
      return { message: record.message, errors: [] };
    }
    if (typeof record.title === 'string' && record.title.trim()) {
      return { message: record.title, errors: [] };
    }
  }

  if (status >= 500) {
    return {
      message: 'Cannot reach the SkillSwap backend (:5147) or the server returned an error.',
      errors: [],
    };
  }

  return { message: `Request failed (HTTP ${status}).`, errors: [] };
}

// ponytail: single-flight promise prevents refresh-token rotation races on concurrent 401s
let refreshInFlight: Promise<StoredSession | null> | null = null;

export async function refreshStoredSession(): Promise<StoredSession | null> {
  if (refreshInFlight) return refreshInFlight;

  refreshInFlight = (async () => {
    const current = loadSession();
    if (!current?.refreshToken || !current?.email) {
      clearSession();
      return null;
    }

    try {
      const res = await fetch(`${API_BASE}/api/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          email: current.email,
          refreshToken: current.refreshToken,
        }),
      });

      if (!res.ok) {
        clearSession();
        return null;
      }

      const envelope = (await res.json()) as ApiResponse<TokenResponse>;
      if (!envelope.success || !envelope.data) {
        clearSession();
        return null;
      }

      const updated: StoredSession = {
        email: envelope.data.email,
        accessToken: envelope.data.accessToken,
        refreshToken: envelope.data.refreshToken,
      };
      saveSession(updated);
      return updated;
    } catch {
      return null;
    } finally {
      refreshInFlight = null;
    }
  })();

  return refreshInFlight;
}

interface RequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
  skipAuthRefresh?: boolean;
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<ApiResponse<T>> {
  const { body, skipAuthRefresh = false, headers: customHeaders, ...rest } = options;

  const execute = async (token?: string): Promise<Response> => {
    const headers = new Headers(customHeaders);
    headers.set('Accept', 'application/json');
    if (body !== undefined) {
      headers.set('Content-Type', 'application/json');
    }
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }

    try {
      return await fetch(`${API_BASE}${path}`, {
        ...rest,
        headers,
        body: body !== undefined ? JSON.stringify(body) : undefined,
      });
    } catch {
      throw new ApiRequestError(
        'Network error: make sure the ASP.NET Core backend is running on http://localhost:5147.',
        0
      );
    }
  };

  const session = loadSession();
  let response = await execute(session?.accessToken);

  if (response.status === 401 && !skipAuthRefresh && session?.refreshToken) {
    const refreshed = await refreshStoredSession();
    if (refreshed?.accessToken) {
      response = await execute(refreshed.accessToken);
    }
  }

  let parsed: unknown = null;
  const text = await response.text();
  if (text) {
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = null;
    }
  }

  if (!response.ok) {
    const { message, errors } = extractErrorMessage(parsed, response.status);
    throw new ApiRequestError(message, response.status, errors);
  }

  const envelope = parsed as ApiResponse<T> | null;
  if (!envelope || envelope.success === false) {
    const { message, errors } = extractErrorMessage(parsed, response.status);
    throw new ApiRequestError(message, envelope?.statusCode ?? response.status, errors);
  }

  return envelope;
}

export const authApi = {
  register(payload: RegisterPayload) {
    return apiRequest<UserResponse>('/api/auth/register', {
      method: 'POST',
      body: payload,
      skipAuthRefresh: true,
    });
  },

  login(payload: LoginPayload) {
    return apiRequest<TokenResponse>('/api/auth/login', {
      method: 'POST',
      body: payload,
      skipAuthRefresh: true,
    });
  },

  checkAuthorized() {
    return apiRequest<string>('/api/auth/authorized', {
      method: 'GET',
    });
  },

  checkAdmin() {
    return apiRequest<string>('/api/auth/admin', {
      method: 'GET',
    });
  },
};
