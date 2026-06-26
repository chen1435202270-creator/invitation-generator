// ──────────────────────────────────────────
// None Auth Provider — 无需认证模式（默认）
// 适用于本地开发、纯前端部署、静态站点托管
// ──────────────────────────────────────────

import type { AuthService, AuthSignResult } from '../types';
import type { User } from '@supabase/supabase-js';
import type { Profile } from '@/types/types';

const NULL_USER: User = {
  id: 'local-dev',
  app_metadata: {},
  user_metadata: {},
  aud: '',
  created_at: '',
} as unknown as User;

const NULL_PROFILE: Profile = {
  id: 'local-dev',
  username: 'local-dev',
  is_admin: true,
};

export const noneAuth: AuthService = {
  name: 'none',

  async getUser(): Promise<User | null> {
    return NULL_USER;
  },

  async getProfile(_userId: string): Promise<Profile | null> {
    return NULL_PROFILE;
  },

  onAuthStateChange(_callback: (user: User | null) => void): () => void {
    // No-op: no real auth state changes
    return () => {};
  },

  async signInWithUsername(
    _username: string,
    _password: string,
  ): Promise<AuthSignResult> {
    return { error: null };
  },

  async signUpWithUsername(
    _username: string,
    _password: string,
  ): Promise<AuthSignResult> {
    return { error: null };
  },

  async signOut(): Promise<void> {
    // No-op
  },
};
