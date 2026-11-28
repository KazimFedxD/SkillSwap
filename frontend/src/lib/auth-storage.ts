import type { AuthUser, StoredSession } from './types.ts';

const STORAGE_KEY = 'skillswap.session.v1';

const CLAIM_ID = 'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier';
const CLAIM_NAME = 'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name';
const CLAIM_EMAIL = 'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress';
const CLAIM_ROLE_MS = 'http://schemas.microsoft.com/ws/2008/06/identity/claims/role';
const CLAIM_ROLE_XML = 'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/role';

function decodeBase64Url(segment: string): string {
  const base64 = segment.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=');
  const binary = atob(padded);
  const bytes = Uint8Array.from(binary, (ch) => ch.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

// ponytail: native Base64URL + TextDecoder over pulling in jwt-decode
export function decodeJwtUser(token: string, fallbackEmail = ''): AuthUser | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;

    const payload = JSON.parse(decodeBase64Url(parts[1])) as Record<string, unknown>;
    const pick = (...keys: string[]): string => {
      for (const k of keys) {
        const val = payload[k];
        if (typeof val === 'string' && val.length > 0) return val;
      }
      return '';
    };

    const email = pick(CLAIM_EMAIL, 'email') || fallbackEmail;
    const username = pick(CLAIM_NAME, 'unique_name', 'name') || email.split('@')[0] || 'Member';
    const id = pick(CLAIM_ID, 'nameid', 'sub');
    const role = pick(CLAIM_ROLE_MS, CLAIM_ROLE_XML, 'role') || 'User';
    const exp = typeof payload.exp === 'number' ? payload.exp : undefined;

    return { id, username, email, role, exp };
  } catch {
    return null;
  }
}

export function isTokenExpired(exp?: number, skewSeconds = 30): boolean {
  if (!exp) return false;
  return exp * 1000 <= Date.now() + skewSeconds * 1000;
}

type SessionListener = (session: StoredSession | null) => void;
const listeners = new Set<SessionListener>();

export function subscribeSession(listener: SessionListener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function loadSession(): StoredSession | null {
  if (typeof localStorage === 'undefined') return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredSession>;
    if (
      typeof parsed.email === 'string' &&
      typeof parsed.accessToken === 'string' &&
      typeof parsed.refreshToken === 'string'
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

export function saveSession(session: StoredSession): void {
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
  }
  listeners.forEach((fn) => fn(session));
}

export function clearSession(): void {
  if (typeof localStorage !== 'undefined') {
    localStorage.removeItem(STORAGE_KEY);
  }
  listeners.forEach((fn) => fn(null));
}
