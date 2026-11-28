import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { authApi, refreshStoredSession } from '../lib/api';
import {
  clearSession,
  decodeJwtUser,
  isTokenExpired,
  loadSession,
  saveSession,
  subscribeSession,
} from '../lib/auth-storage';
import type { AuthUser, LoginPayload, RegisterPayload } from '../lib/types';

export type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated';

export interface RegisterOutcome {
  autoLoggedIn: boolean;
  email: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  status: AuthStatus;
  serverVerifiedMessage: string | null;
  login: (payload: LoginPayload) => Promise<void>;
  register: (payload: RegisterPayload) => Promise<RegisterOutcome>;
  logout: () => void;
  refreshSession: () => Promise<boolean>;
  verifyServerSession: () => Promise<string>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [status, setStatus] = useState<AuthStatus>('loading');
  const [serverVerifiedMessage, setServerVerifiedMessage] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = subscribeSession((session) => {
      if (!session) {
        setUser(null);
        setStatus('unauthenticated');
        setServerVerifiedMessage(null);
        return;
      }
      const decoded = decodeJwtUser(session.accessToken, session.email);
      if (decoded) {
        setUser(decoded);
        setStatus('authenticated');
      }
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    let cancelled = false;

    const bootstrap = async () => {
      const existing = loadSession();
      if (!existing) {
        if (!cancelled) setStatus('unauthenticated');
        return;
      }

      let activeSession = existing;
      const decoded = decodeJwtUser(existing.accessToken, existing.email);

      if (!decoded || isTokenExpired(decoded.exp)) {
        const refreshed = await refreshStoredSession();
        if (!refreshed) {
          if (!cancelled) {
            setUser(null);
            setStatus('unauthenticated');
          }
          return;
        }
        activeSession = refreshed;
      }

      const activeUser = decodeJwtUser(activeSession.accessToken, activeSession.email);
      if (!activeUser) {
        clearSession();
        if (!cancelled) setStatus('unauthenticated');
        return;
      }

      if (!cancelled) {
        setUser(activeUser);
        setStatus('authenticated');
      }

      try {
        const res = await authApi.checkAuthorized();
        if (!cancelled && res.data) {
          setServerVerifiedMessage(res.data);
        }
      } catch {
        // If backend rejects token and refresh also failed, subscribeSession already cleared state
      }
    };

    void bootstrap();
    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(async (payload: LoginPayload) => {
    const res = await authApi.login({
      email: payload.email.trim(),
      password: payload.password,
    });
    if (!res.data) {
      throw new Error('Authentication response did not include tokens.');
    }

    saveSession({
      email: res.data.email,
      accessToken: res.data.accessToken,
      refreshToken: res.data.refreshToken,
    });

    try {
      const verified = await authApi.checkAuthorized();
      setServerVerifiedMessage(verified.data ?? null);
    } catch {
      // Non-fatal: JWT claims already hydrated session
    }
  }, []);

  const register = useCallback(
    async (payload: RegisterPayload): Promise<RegisterOutcome> => {
      const trimmedEmail = payload.email.trim();
      await authApi.register({
        username: payload.username.trim(),
        email: trimmedEmail,
        password: payload.password,
      });

      try {
        await login({ email: trimmedEmail, password: payload.password });
        return { autoLoggedIn: true, email: trimmedEmail };
      } catch {
        return { autoLoggedIn: false, email: trimmedEmail };
      }
    },
    [login]
  );

  const logout = useCallback(() => {
    clearSession();
  }, []);

  const refreshSession = useCallback(async (): Promise<boolean> => {
    const updated = await refreshStoredSession();
    return Boolean(updated);
  }, []);

  const verifyServerSession = useCallback(async (): Promise<string> => {
    const res = await authApi.checkAuthorized();
    const detail = res.data ?? res.message;
    setServerVerifiedMessage(detail);
    return detail;
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      status,
      serverVerifiedMessage,
      login,
      register,
      logout,
      refreshSession,
      verifyServerSession,
    }),
    [user, status, serverVerifiedMessage, login, register, logout, refreshSession, verifyServerSession]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside <AuthProvider>');
  }
  return ctx;
}
