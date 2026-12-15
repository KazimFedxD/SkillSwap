import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { authApi } from '../api/auth';
import {
  AUTH_STORAGE_KEY,
  clearStoredAuth,
  getStoredAuth,
  setStoredAuth,
  subscribeAuthStorage,
  type StoredAuth,
} from '../api/client';
import { usersApi } from '../api/users';
import { queryKeys } from '../hooks/queryKeys';
import type { LoginRequest, MyProfileResponse, RegisterRequest } from '../types/api';

interface RegisterOptions {
  keepOnOnboarding?: boolean;
}

interface AuthContextValue {
  tokens: StoredAuth | null;
  user: MyProfileResponse | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  isBootstrapping: boolean;
  pendingOnboarding: boolean;
  completeOnboarding: () => void;
  login: (req: LoginRequest) => Promise<MyProfileResponse>;
  register: (req: RegisterRequest, options?: RegisterOptions) => Promise<{ autoLoggedIn: boolean }>;
  logout: () => void;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [tokens, setTokens] = useState<StoredAuth | null>(getStoredAuth);
  const [pendingOnboarding, setPendingOnboarding] = useState(false);

  useEffect(() => {
    const unsubscribe = subscribeAuthStorage((next) => {
      setTokens(next);
      if (!next) {
        setPendingOnboarding(false);
        queryClient.setQueryData(queryKeys.users.me, null);
        queryClient.removeQueries({ queryKey: queryKeys.exchanges.all });
        queryClient.removeQueries({ queryKey: queryKeys.favours.all });
      }
    });

    const onStorage = (e: StorageEvent) => {
      if (e.key === AUTH_STORAGE_KEY) {
        const latest = getStoredAuth();
        setTokens(latest);
        if (!latest) {
          setPendingOnboarding(false);
          queryClient.setQueryData(queryKeys.users.me, null);
        }
      }
    };

    window.addEventListener('storage', onStorage);
    return () => {
      unsubscribe();
      window.removeEventListener('storage', onStorage);
    };
  }, [queryClient]);

  const meQuery = useQuery({
    queryKey: queryKeys.users.me,
    queryFn: usersApi.getMe,
    enabled: Boolean(tokens?.accessToken),
    retry: false,
    staleTime: 30_000,
  });

  useEffect(() => {
    if (meQuery.isError && tokens?.accessToken) {
      // If hydration fails after refresh rotation attempt, clear stale tokens
      clearStoredAuth();
    }
  }, [meQuery.isError, tokens?.accessToken]);

  const completeOnboarding = useCallback(() => {
    setPendingOnboarding(false);
  }, []);

  const login = useCallback(
    async (req: LoginRequest): Promise<MyProfileResponse> => {
      const tokenData = await authApi.login({
        email: req.email.trim(),
        password: req.password,
      });
      setStoredAuth(tokenData);
      const profile = await queryClient.fetchQuery({
        queryKey: queryKeys.users.me,
        queryFn: usersApi.getMe,
      });
      return profile;
    },
    [queryClient]
  );

  const register = useCallback(
    async (req: RegisterRequest, options?: RegisterOptions): Promise<{ autoLoggedIn: boolean }> => {
      if (options?.keepOnOnboarding) {
        setPendingOnboarding(true);
      }
      try {
        await authApi.register({
          username: req.username.trim(),
          email: req.email.trim(),
          password: req.password,
        });
        try {
          await login({ email: req.email.trim(), password: req.password });
          return { autoLoggedIn: true };
        } catch {
          return { autoLoggedIn: false };
        }
      } catch (err) {
        setPendingOnboarding(false);
        throw err;
      }
    },
    [login]
  );

  const logout = useCallback(() => {
    setPendingOnboarding(false);
    clearStoredAuth();
    queryClient.setQueryData(queryKeys.users.me, null);
    queryClient.removeQueries({ queryKey: queryKeys.exchanges.all });
    queryClient.removeQueries({ queryKey: queryKeys.favours.all });
  }, [queryClient]);

  const refreshProfile = useCallback(async () => {
    if (!tokens?.accessToken) return;
    await queryClient.invalidateQueries({ queryKey: queryKeys.users.me });
  }, [queryClient, tokens?.accessToken]);

  const user = tokens?.accessToken ? (meQuery.data ?? null) : null;
  const isBootstrapping = Boolean(tokens?.accessToken) && meQuery.isLoading && !meQuery.data;
  const isAuthenticated = Boolean(tokens?.accessToken && user);
  const isAdmin = Boolean(user?.isAdmin);

  const value = useMemo<AuthContextValue>(
    () => ({
      tokens,
      user,
      isAuthenticated,
      isAdmin,
      isBootstrapping,
      pendingOnboarding,
      completeOnboarding,
      login,
      register,
      logout,
      refreshProfile,
    }),
    [
      tokens,
      user,
      isAuthenticated,
      isAdmin,
      isBootstrapping,
      pendingOnboarding,
      completeOnboarding,
      login,
      register,
      logout,
      refreshProfile,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
