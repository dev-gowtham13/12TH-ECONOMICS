import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import {
  bindAuthenticatedStudent,
  clearAuthToken,
  getAuthApiBaseUrl,
  getAuthToken,
  hydrateSmartLearningFromServer,
  setAuthToken,
} from '../lib/smartLearning';
import type { AuthUser } from '../types';

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  googleEnabled: boolean;
  login: (email: string, password: string, rememberMe: boolean) => Promise<void>;
  register: (fullName: string, email: string, password: string) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  forgotPassword: (email: string) => Promise<{ message: string; resetUrl?: string }>;
  resetPassword: (token: string, newPassword: string) => Promise<string>;
  completeOAuthToken: (token: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function mapSupabaseUser(u: {
  id: string;
  email?: string;
  created_at?: string;
  user_metadata?: Record<string, unknown>;
}): AuthUser {
  const fullName =
    (typeof u.user_metadata?.full_name === 'string' && u.user_metadata.full_name) ||
    (typeof u.user_metadata?.name === 'string' && u.user_metadata.name) ||
    u.email?.split('@')[0] ||
    'மாணவர்';
  return {
    id: u.id,
    fullName,
    email: u.email || '',
    provider: 'supabase',
    avatarUrl:
      typeof u.user_metadata?.avatar_url === 'string'
        ? u.user_metadata.avatar_url
        : undefined,
    createdAt: u.created_at || new Date().toISOString(),
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [googleEnabled, setGoogleEnabled] = useState(isSupabaseConfigured);

  const syncUserSession = useCallback(async (nextUser: AuthUser | null) => {
    setUser(nextUser);
    if (nextUser) {
      bindAuthenticatedStudent(nextUser.id, nextUser.fullName);
      await hydrateSmartLearningFromServer(nextUser.id);
    }
  }, []);

  useEffect(() => {
    let active = true;

    async function init() {
      if (isSupabaseConfigured && supabase) {
        try {
          const { data } = await supabase.auth.getSession();
          if (active && data.session?.user) {
            await syncUserSession(mapSupabaseUser(data.session.user));
          }
        } finally {
          if (active) setLoading(false);
        }
        return;
      }

      const base = getAuthApiBaseUrl();
      // Check Google OAuth availability
      void fetch(`${base}/api/auth/providers`)
        .then((r) => (r.ok ? r.json() : null))
        .then((data: { google?: boolean } | null) => {
          if (active && data && typeof data.google === 'boolean') {
            setGoogleEnabled(data.google);
          }
        })
        .catch(() => undefined);

      const token = getAuthToken();
      if (!token) {
        if (active) setLoading(false);
        return;
      }

      try {
        const res = await fetch(`${base}/api/auth/me`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) {
          clearAuthToken();
          if (active) setUser(null);
        } else {
          const data = (await res.json()) as { user: AuthUser };
          if (active && data.user) {
            await syncUserSession(data.user);
          }
        }
      } catch {
        // Keep offline user? Better require valid session or fail gracefully
        clearAuthToken();
      } finally {
        if (active) setLoading(false);
      }
    }

    void init();

    if (isSupabaseConfigured && supabase) {
      const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
        if (session?.user) {
          void syncUserSession(mapSupabaseUser(session.user));
        } else {
          setUser(null);
        }
      });
      return () => {
        active = false;
        sub.subscription.unsubscribe();
      };
    }

    return () => {
      active = false;
    };
  }, [syncUserSession]);

  const login = useCallback(
    async (email: string, password: string, rememberMe: boolean) => {
      if (isSupabaseConfigured && supabase) {
        const { data, error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (error) throw new Error(error.message);
        if (data.user) {
          await syncUserSession(mapSupabaseUser(data.user));
        }
        return;
      }

      const base = getAuthApiBaseUrl();
      const res = await fetch(`${base}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, rememberMe }),
      });
      const data = (await res.json()) as {
        token?: string;
        user?: AuthUser;
        error?: string;
      };
      if (!res.ok || !data.token || !data.user) {
        throw new Error(data.error || 'உள்நுழைவு தோல்வியடைந்தது.');
      }
      setAuthToken(data.token, rememberMe);
      await syncUserSession(data.user);
    },
    [syncUserSession]
  );

  const register = useCallback(
    async (fullName: string, email: string, password: string) => {
      if (isSupabaseConfigured && supabase) {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { full_name: fullName },
            emailRedirectTo: `${window.location.origin}/auth/callback`,
          },
        });
        if (error) throw new Error(error.message);
        if (data.user) {
          await syncUserSession(mapSupabaseUser(data.user));
        }
        return;
      }

      const base = getAuthApiBaseUrl();
      const res = await fetch(`${base}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fullName, email, password }),
      });
      const data = (await res.json()) as {
        token?: string;
        user?: AuthUser;
        error?: string;
      };
      if (!res.ok || !data.token || !data.user) {
        throw new Error(data.error || 'பதிவு தோல்வியடைந்தது.');
      }
      setAuthToken(data.token, true);
      await syncUserSession(data.user);
    },
    [syncUserSession]
  );

  const loginWithGoogle = useCallback(async () => {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
        },
      });
      if (error) throw new Error(error.message);
      return;
    }

    const base = getAuthApiBaseUrl();
    const redirectOrigin = encodeURIComponent(window.location.origin);
    window.location.href = `${base}/api/auth/google?redirect=${redirectOrigin}`;
  }, []);

  const forgotPassword = useCallback(async (email: string) => {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (error) throw new Error(error.message);
      return {
        message: 'கடவுச்சொல் மீட்டமைப்பு இணைப்பு உங்கள் மின்னஞ்சலுக்கு அனுப்பப்பட்டது.',
      };
    }

    const base = getAuthApiBaseUrl();
    const res = await fetch(`${base}/api/auth/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    });
    const data = (await res.json()) as {
      message?: string;
      resetUrl?: string;
      error?: string;
    };
    if (!res.ok) {
      throw new Error(data.error || 'கோரிக்கை தோல்வியடைந்தது.');
    }
    return {
      message:
        data.message ||
        'உங்கள் மின்னஞ்சல் பதிவு செய்யப்பட்டிருந்தால், கடவுச்சொல் மீட்டமைப்பு இணைப்பு உருவாக்கப்பட்டுள்ளது.',
      resetUrl: data.resetUrl,
    };
  }, []);

  const resetPassword = useCallback(async (token: string, newPassword: string) => {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw new Error(error.message);
      return 'கடவுச்சொல் வெற்றிகரமாக மாற்றப்பட்டது.';
    }

    const base = getAuthApiBaseUrl();
    const res = await fetch(`${base}/api/auth/reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token, newPassword }),
    });
    const data = (await res.json()) as { message?: string; error?: string };
    if (!res.ok) {
      throw new Error(data.error || 'கடவுச்சொல் மாற்றம் தோல்வியடைந்தது.');
    }
    return data.message || 'கடவுச்சொல் வெற்றிகரமாக மாற்றப்பட்டது.';
  }, []);

  const completeOAuthToken = useCallback(
    async (token: string) => {
      setAuthToken(token, true);
      const base = getAuthApiBaseUrl();
      const res = await fetch(`${base}/api/auth/me`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        clearAuthToken();
        throw new Error('Google உள்நுழைவு அமர்வு சரிபார்க்க முடியவில்லை.');
      }
      const data = (await res.json()) as { user: AuthUser };
      await syncUserSession(data.user);
    },
    [syncUserSession]
  );

  const logout = useCallback(async () => {
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
    }
    clearAuthToken();
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        googleEnabled,
        login,
        register,
        loginWithGoogle,
        forgotPassword,
        resetPassword,
        completeOAuthToken,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
