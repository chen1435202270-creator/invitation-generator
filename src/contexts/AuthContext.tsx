import { createContext, useContext, useEffect, useState, useCallback, type ReactNode } from 'react';
import type { User } from '@supabase/supabase-js';
import type { Profile } from '@/types/types';
import { getAuthService } from '@/services';

// ── 类型定义 ──────────────────────────────

interface AuthContextType {
  user: User | null;
  profile: Profile | null;
  loading: boolean;
  signInWithUsername: (username: string, password: string) => Promise<{ error: Error | null }>;
  signUpWithUsername: (username: string, password: string) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// ── Provider ──────────────────────────────

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  const auth = getAuthService();

  const refreshProfile = useCallback(async () => {
    if (!user) {
      setProfile(null);
      return;
    }
    const profileData = await auth.getProfile(user.id);
    setProfile(profileData);
  }, [user, auth]);

  useEffect(() => {
    let cancelled = false;

    const init = async () => {
      try {
        const currentUser = await auth.getUser();
        if (cancelled) return;
        setUser(currentUser);

        if (currentUser) {
          const profileData = await auth.getProfile(currentUser.id);
          if (!cancelled) setProfile(profileData);
        }
      } catch (err) {
        console.error('[AuthContext] init failed:', err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    init();

    // 订阅认证状态变化
    const unsubscribe = auth.onAuthStateChange((newUser) => {
      if (cancelled) return;
      setUser(newUser);
      if (newUser) {
        auth.getProfile(newUser.id).then((p) => {
          if (!cancelled) setProfile(p);
        }).catch(() => {});
      } else {
        setProfile(null);
      }
    });

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [auth]);

  const signInWithUsername = useCallback(async (username: string, password: string) => {
    return auth.signInWithUsername(username, password);
  }, [auth]);

  const signUpWithUsername = useCallback(async (username: string, password: string) => {
    return auth.signUpWithUsername(username, password);
  }, [auth]);

  const signOut = useCallback(async () => {
    try {
      await auth.signOut();
      setUser(null);
      setProfile(null);
    } catch (err) {
      console.error('[AuthContext] signOut failed:', err);
    }
  }, [auth]);

  return (
    <AuthContext.Provider value={{
      user, profile, loading,
      signInWithUsername, signUpWithUsername,
      signOut, refreshProfile,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

// ── Hook ──────────────────────────────────

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (context === undefined) {
    // 降级：AuthProvider 未挂载时返回无害默认值，避免整个应用崩溃
    if (import.meta.env.DEV) {
      console.warn('[AuthContext] useAuth called without AuthProvider — using no-op fallback');
    }
    const noop = async () => {};
    return {
      user: null,
      profile: null,
      loading: false,
      signInWithUsername: async () => ({ error: null }),
      signUpWithUsername: async () => ({ error: null }),
      signOut: noop,
      refreshProfile: noop,
    };
  }
  return context;
}
