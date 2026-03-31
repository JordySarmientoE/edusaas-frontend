/* eslint-disable react-refresh/only-export-components */
import {
  createContext,
  useEffect,
  useMemo,
  startTransition,
  useState,
  type PropsWithChildren
} from 'react';
import {
  completeLoginContext as completeLoginContextRequest,
  login as loginRequest,
  logout as logoutRequest,
  register as registerRequest
} from '../api/auth.api';
import { clearAuthTokens, configureAuthClient, setAuthTokens } from '../api/client';
import type { AuthMembership, AuthUser, LoginResponse } from '../types/auth';

type PendingContextSession = {
  status: 'pending_context';
  user: AuthUser;
  memberships: AuthMembership[];
  contextToken: string;
};

type AuthenticatedSession = {
  status: 'authenticated';
  user: AuthUser;
  memberships: AuthMembership[];
  activeMembership: AuthMembership | null;
  accessToken: string;
  refreshToken: string;
  contextToken: string | null;
};

type StoredSession = PendingContextSession | AuthenticatedSession;

interface AuthContextValue {
  user: AuthUser | null;
  memberships: AuthMembership[];
  activeMembership: AuthMembership | null;
  authStatus: 'anonymous' | 'pending_context' | 'authenticated';
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<'pending_context' | 'authenticated'>;
  register: (payload: {
    firstName: string;
    lastName: string;
    phoneNumber?: string;
    email: string;
    password: string;
  }) => Promise<'pending_context' | 'authenticated'>;
  completeLoginContext: (membershipId: string) => Promise<void>;
  logout: () => Promise<void>;
  updateCurrentUser: (patch: Partial<AuthUser>) => void;
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const STORAGE_KEY = 'edusaas.auth';

function readStoredSession(): StoredSession | null {
  if (typeof window === 'undefined') {
    return null;
  }

  const stored = localStorage.getItem(STORAGE_KEY);
  if (!stored) {
    return null;
  }

  try {
    return JSON.parse(stored) as StoredSession;
  } catch {
    localStorage.removeItem(STORAGE_KEY);
    return null;
  }
}

function buildPendingSession(response: LoginResponse): PendingContextSession {
  return {
    status: 'pending_context',
    user: response.user,
    memberships: response.memberships,
    contextToken: response.contextToken ?? ''
  };
}

function clearStoredSession() {
  if (typeof window !== 'undefined') {
    localStorage.removeItem(STORAGE_KEY);
  }
}

export function AuthProvider({ children }: PropsWithChildren) {
  const [session, setSession] = useState<StoredSession | null>(() => readStoredSession());
  const [isLoading] = useState(false);

  useEffect(() => {
    configureAuthClient({
      onTokensRefresh(nextTokens) {
        startTransition(() => {
          setSession((current) => {
            if (!current || current.status !== 'authenticated') {
              return current;
            }

            return {
              ...current,
              ...nextTokens
            };
          });
        });
      },
      onUnauthorized() {
        clearSession();
      }
    });
  }, []);

  useEffect(() => {
    if (!session) {
      clearAuthTokens();
      clearStoredSession();
      return;
    }

    if (session.status === 'authenticated') {
      setAuthTokens({
        accessToken: session.accessToken,
        refreshToken: session.refreshToken
      });
      localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
      return;
    }

    clearAuthTokens();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
  }, [session]);

  function clearSession() {
    startTransition(() => {
      setSession(null);
    });
  }

  async function hydrateAccess(response: LoginResponse): Promise<'pending_context' | 'authenticated'> {
    if (response.requiresMembershipSelection) {
      startTransition(() => {
        setSession(buildPendingSession(response));
      });
      return 'pending_context';
    }

    if (!response.accessToken || !response.refreshToken) {
      startTransition(() => {
        setSession(buildPendingSession(response));
      });
      return 'pending_context';
    }

    const activeMembership =
      response.memberships.find((membership) => membership.id === response.activeMembershipId) ?? null;
    const accessToken = response.accessToken;
    const refreshToken = response.refreshToken;

    startTransition(() => {
      setSession({
        status: 'authenticated',
        user: {
          ...response.user,
          schoolName: activeMembership?.schoolName ?? undefined
        },
        memberships: response.memberships,
        activeMembership,
        accessToken,
        refreshToken,
        contextToken: response.contextToken ?? null
      });
    });

    return 'authenticated';
  }

  const value = useMemo<AuthContextValue>(
    () => ({
      user: session?.user ?? null,
      memberships: session?.memberships ?? [],
      activeMembership: session?.status === 'authenticated' ? session.activeMembership : null,
      authStatus: session?.status ?? 'anonymous',
      isAuthenticated: session?.status === 'authenticated',
      isLoading,
      async login(email, password) {
        const response = await loginRequest({ email, password });
        return hydrateAccess(response);
      },
      async register(payload) {
        const response = await registerRequest(payload);
        return hydrateAccess(response);
      },
      async completeLoginContext(membershipId) {
        const current = readStoredSession();
        if (!current || current.status !== 'pending_context' || !current.contextToken) {
          throw new Error('No hay una sesión pendiente de contexto');
        }

        const response = await completeLoginContextRequest({
          contextToken: current.contextToken,
          membershipId
        });

        const activeMembership = response.activeMembership;
        const nextMemberships = current.memberships;
        const nextUser: AuthUser = {
          ...current.user,
          role: activeMembership?.role ?? null,
          schoolId: activeMembership?.schoolId ?? null,
          membershipId: activeMembership?.id ?? null,
          schoolName: activeMembership?.schoolName ?? undefined
        };

        startTransition(() => {
          setSession({
            status: 'authenticated',
            user: nextUser,
            memberships: nextMemberships,
            activeMembership,
            accessToken: response.accessToken,
            refreshToken: response.refreshToken,
            contextToken: response.contextToken
          });
        });
      },
      async logout() {
        try {
          if (session?.status === 'authenticated') {
            await logoutRequest();
          }
        } catch {
          // Aunque falle el cierre remoto, liberamos la sesión local.
        }
        clearSession();
      },
      updateCurrentUser(patch) {
        startTransition(() => {
          setSession((current) => {
            if (!current) {
              return current;
            }

            return {
              ...current,
              user: {
                ...current.user,
                ...patch
              }
            };
          });
        });
      }
    }),
    [isLoading, session]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
