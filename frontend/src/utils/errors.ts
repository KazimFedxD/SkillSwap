import axios from 'axios';
import { API_HOST } from '../config';

export class ApiHttpError extends Error {
  status?: number;
  payload?: unknown;
  isNetworkError?: boolean;

  constructor(
    message: string,
    options?: { status?: number; payload?: unknown; isNetworkError?: boolean }
  ) {
    super(message);
    this.name = 'ApiHttpError';
    this.status = options?.status;
    this.payload = options?.payload;
    this.isNetworkError = options?.isNetworkError;
  }
}

export function extractErrorMessage(
  err: unknown,
  fallback = 'Something went wrong. Please try again.'
): string {
  if (!err) return fallback;

  if (err instanceof TypeError && err.message.toLowerCase().includes('fetch')) {
    return 'Unable to reach the SkillSwap server. Check your connection and try again.';
  }

  let status: number | undefined;
  let payload: unknown;
  let isNetworkError = false;

  if (axios.isAxiosError(err)) {
    status = err.response?.status;
    payload = err.response?.data;
    isNetworkError = !err.response;
  } else if (err instanceof ApiHttpError) {
    status = err.status;
    payload = err.payload;
    isNetworkError = Boolean(err.isNetworkError);
  } else if (typeof err === 'object' && err !== null) {
    const obj = err as { status?: number; payload?: unknown; isNetworkError?: boolean };
    status = obj.status;
    payload = obj.payload;
    isNetworkError = Boolean(obj.isNetworkError);
  }

  if (isNetworkError) {
    // Name the host we actually called: a DNS/TLS/CORS failure is invisible
    // otherwise and reads like "the backend is down" when it may not be.
    return `Network error reaching ${API_HOST}. Please verify the SkillSwap backend server is running.`;
  }

  if (payload && typeof payload === 'object') {
    const record = payload as Record<string, unknown>;

    // SkillSwap ErrorResponse<T>: { success: false, message, errors: [{ type, message }] }
    if (Array.isArray(record.errors) && record.errors.length > 0) {
      const messages = record.errors
        .map((e) =>
          e && typeof e === 'object' && 'message' in e
            ? String((e as { message: unknown }).message)
            : ''
        )
        .filter(Boolean);
      if (messages.length > 0) return messages.join(' ');
    }

    // ASP.NET Core ValidationProblemDetails: { title, errors: { field: string[] } }
    if (record.errors && typeof record.errors === 'object' && !Array.isArray(record.errors)) {
      const fieldMessages = Object.entries(record.errors as Record<string, unknown>).flatMap(
        ([field, msgs]) =>
          Array.isArray(msgs) ? msgs.map((m) => `${field}: ${String(m)}`) : []
      );
      if (fieldMessages.length > 0) return fieldMessages.join(' | ');
    }

    if (typeof record.message === 'string' && record.message.trim()) {
      return record.message;
    }
    if (typeof record.title === 'string' && record.title.trim()) {
      return record.title;
    }
  }

  switch (status) {
    case 400:
      return 'Invalid request. Please check your inputs.';
    case 401:
      return 'Your session has expired. Please log in again.';
    case 403:
      return 'You do not have permission to perform this action.';
    case 404:
      return 'The requested resource was not found.';
    case 500:
      return 'An unexpected server error occurred. Please try again later.';
  }

  if (err instanceof Error && err.message.trim()) {
    return err.message;
  }

  return fallback;
}

export function isNotFoundError(err: unknown): boolean {
  if (axios.isAxiosError(err)) return err.response?.status === 404;
  if (err instanceof ApiHttpError) return err.status === 404;
  if (typeof err === 'object' && err !== null && 'status' in err) {
    return (err as { status?: number }).status === 404;
  }
  return false;
}
