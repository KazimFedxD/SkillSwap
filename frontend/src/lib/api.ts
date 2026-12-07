import { clearSession, loadSession, saveSession } from './auth-storage.ts';
import { normalizeExchange } from './exchanges-utils.ts';
import {
  buildSkillFilterBody,
  filterAndDedupeSkills,
  hasAdvancedSkillFilters,
} from './skills-utils.ts';
import type {
  ApiError,
  ApiResponse,
  CategoryItem,
  CategoryPayload,
  CounterExchangePayload,
  CreateExchangePayload,
  ExchangeRecord,
  ListingTypeCode,
  LoginPayload,
  MatchMode,
  RegisterPayload,
  SkillFilterParams,
  SkillItem,
  SkillPayload,
  StoredSession,
  TokenResponse,
  UserNameItem,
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

function isEmptyNotFound(err: unknown): boolean {
  return err instanceof ApiRequestError && err.status === 404;
}

function withQueryParam(path: string, query?: string): string {
  const trimmed = query?.trim();
  if (!trimmed) return path;
  const qs = new URLSearchParams({ query: trimmed }).toString();
  return `${path}?${qs}`;
}

async function fetchSkillsGet(query?: string): Promise<SkillItem[]> {
  try {
    const res = await apiRequest<SkillItem[]>(withQueryParam('/api/skill', query), {
      method: 'GET',
    });
    return res.data ?? [];
  } catch (err) {
    if (isEmptyNotFound(err)) return [];
    throw err;
  }
}

export const skillsApi = {
  async list(filters: SkillFilterParams = {}): Promise<SkillItem[]> {
    if (!hasAdvancedSkillFilters(filters)) {
      const items = await fetchSkillsGet(filters.query);
      return filterAndDedupeSkills(items, filters);
    }

    try {
      const res = await apiRequest<SkillItem[]>(withQueryParam('/api/skill', filters.query), {
        method: 'POST',
        body: buildSkillFilterBody(filters),
      });
      return filterAndDedupeSkills(res.data ?? [], filters);
    } catch (err) {
      if (isEmptyNotFound(err)) return [];
      throw err;
    }
  },

  async listAll(filters: Omit<SkillFilterParams, 'listingType'> = {}): Promise<SkillItem[]> {
    const [offered, wanted] = await Promise.all([
      skillsApi.list({ ...filters, listingType: 0 }),
      skillsApi.list({ ...filters, listingType: 1 }),
    ]);
    return filterAndDedupeSkills([...offered, ...wanted], filters);
  },

  async getById(id: number): Promise<SkillItem> {
    const res = await apiRequest<SkillItem>(`/api/skill/${id}`, {
      method: 'GET',
    });
    if (!res.data) {
      throw new ApiRequestError('Skill details were empty.', 404);
    }
    return res.data;
  },

  async create(payload: SkillPayload): Promise<SkillItem> {
    const res = await apiRequest<SkillItem>('/api/skill/create', {
      method: 'POST',
      body: {
        name: payload.name.trim(),
        description: payload.description.trim(),
        proficiencyLevel: payload.proficiencyLevel,
        categoryName: payload.categoryName.trim(),
        listingType: payload.listingType,
      },
    });
    if (!res.data) {
      throw new ApiRequestError('Skill creation returned no data.', 500);
    }
    return res.data;
  },

  async update(id: number, payload: SkillPayload): Promise<SkillItem> {
    const res = await apiRequest<SkillItem>(`/api/skill/${id}`, {
      method: 'PUT',
      body: {
        name: payload.name.trim(),
        description: payload.description.trim(),
        proficiencyLevel: payload.proficiencyLevel,
        categoryName: payload.categoryName.trim(),
        listingType: payload.listingType,
      },
    });
    if (!res.data) {
      throw new ApiRequestError('Skill update returned no data.', 500);
    }
    return res.data;
  },

  async remove(id: number): Promise<void> {
    await apiRequest<null>(`/api/skill/${id}`, {
      method: 'DELETE',
    });
  },

  async findUsersBySkill(
    skillNames: string[],
    matchMode: MatchMode = 1,
    listingType: ListingTypeCode = 0
  ): Promise<UserNameItem[]> {
    const params = new URLSearchParams();
    for (const name of skillNames) {
      const trimmed = name.trim();
      if (trimmed) params.append('skillNames', trimmed);
    }
    params.set('matchMode', String(matchMode));
    params.set('listingType', String(listingType));

    try {
      const res = await apiRequest<UserNameItem[]>(
        `/api/skill/users-by-skill?${params.toString()}`,
        {
          method: 'POST',
        }
      );
      return res.data ?? [];
    } catch (err) {
      if (isEmptyNotFound(err)) return [];
      throw err;
    }
  },
};

export const categoriesApi = {
  async list(query?: string): Promise<CategoryItem[]> {
    try {
      const res = await apiRequest<CategoryItem[]>(withQueryParam('/api/category', query), {
        method: 'GET',
      });
      return res.data ?? [];
    } catch (err) {
      if (isEmptyNotFound(err)) return [];
      throw err;
    }
  },

  async getByIdOrName(idOrName: string | number): Promise<CategoryItem> {
    const res = await apiRequest<CategoryItem>(
      `/api/category/${encodeURIComponent(String(idOrName))}`,
      { method: 'GET' }
    );
    if (!res.data) {
      throw new ApiRequestError('Category details were empty.', 404);
    }
    return res.data;
  },

  async create(payload: CategoryPayload): Promise<CategoryItem> {
    const res = await apiRequest<CategoryItem>('/api/category', {
      method: 'POST',
      body: {
        name: payload.name.trim(),
        description: payload.description.trim(),
      },
    });
    if (!res.data) {
      throw new ApiRequestError('Category creation returned no data.', 500);
    }
    return res.data;
  },

  async update(id: number, payload: CategoryPayload): Promise<CategoryItem> {
    const res = await apiRequest<CategoryItem>(`/api/category/${id}`, {
      method: 'PUT',
      body: {
        name: payload.name.trim(),
        description: payload.description.trim(),
      },
    });
    if (!res.data) {
      throw new ApiRequestError('Category update returned no data.', 500);
    }
    return res.data;
  },

  async remove(id: number): Promise<void> {
    await apiRequest<null>(`/api/category/${id}`, {
      method: 'DELETE',
    });
  },
};

export const exchangesApi = {
  async list(): Promise<ExchangeRecord[]> {
    try {
      const res = await apiRequest<unknown[]>('/api/exchange', {
        method: 'GET',
      });
      const items = (res.data ?? []).map((raw) => normalizeExchange(raw));
      return items.sort((a, b) => b.id - a.id);
    } catch (err) {
      if (isEmptyNotFound(err)) return [];
      throw err;
    }
  },

  async getById(exchangeId: number): Promise<ExchangeRecord> {
    const res = await apiRequest<unknown>(`/api/exchange/${exchangeId}`, {
      method: 'GET',
    });
    if (!res.data) {
      throw new ApiRequestError('Exchange details were empty.', 404);
    }
    return normalizeExchange(res.data);
  },

  async create(payload: CreateExchangePayload): Promise<ExchangeRecord> {
    const res = await apiRequest<unknown>('/api/exchange/create', {
      method: 'POST',
      body: {
        title: payload.title.trim(),
        offerorId: payload.offerorId,
        offereeId: payload.offereeId,
        offeredItems: payload.offeredItems,
        requestedItems: payload.requestedItems,
        offerorDescription: payload.offerorDescription.trim(),
        offereeDescription: payload.offereeDescription.trim(),
      },
    });
    if (!res.data) {
      throw new ApiRequestError('Exchange creation returned no data.', 500);
    }
    return normalizeExchange(res.data);
  },

  async counter(
    exchangeId: number,
    payload: CounterExchangePayload
  ): Promise<ExchangeRecord> {
    const res = await apiRequest<unknown>(`/api/exchange/${exchangeId}/counter`, {
      method: 'POST',
      body: {
        parentExchangeId: payload.parentExchangeId,
        title: payload.title.trim(),
        offeredItems: payload.offeredItems,
        requestedItems: payload.requestedItems,
        offerorDescription: payload.offerorDescription.trim(),
        offereeDescription: payload.offereeDescription.trim(),
      },
    });
    if (!res.data) {
      throw new ApiRequestError('Counter-offer returned no data.', 500);
    }
    return normalizeExchange(res.data);
  },

  async accept(exchangeId: number): Promise<ExchangeRecord> {
    const res = await apiRequest<unknown>(`/api/exchange/${exchangeId}/accept`, {
      method: 'POST',
    });
    if (!res.data) {
      throw new ApiRequestError('Accept exchange returned no data.', 500);
    }
    return normalizeExchange(res.data);
  },

  async reject(exchangeId: number): Promise<ExchangeRecord> {
    const res = await apiRequest<unknown>(`/api/exchange/${exchangeId}/reject`, {
      method: 'POST',
    });
    if (!res.data) {
      throw new ApiRequestError('Reject exchange returned no data.', 500);
    }
    return normalizeExchange(res.data);
  },

  async cancel(exchangeId: number): Promise<ExchangeRecord> {
    const res = await apiRequest<unknown>(`/api/exchange/${exchangeId}/cancel`, {
      method: 'POST',
    });
    if (!res.data) {
      throw new ApiRequestError('Cancel exchange returned no data.', 500);
    }
    return normalizeExchange(res.data);
  },
};
