// ──────────────────────────────────────────
// Supabase Auth Provider
// 需要设置环境变量: VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY
// ──────────────────────────────────────────

import type { AuthService, AuthSignResult } from '../types';
import type { User } from '@supabase/supabase-js';
import type { Profile } from '@/types/types';
import { supabase } from '@/db/supabase';

export const supabaseAuth: AuthService = {
  name: 'supabase',

  async getUser(): Promise<User | null> {
    try {
      const { data } = await supabase.auth.getSession();
      return data?.session?.user ?? null;
    } catch {
      return null;
    }
  },

  async getProfile(userId: string): Promise<Profile | null> {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle();
      if (error || !data) return null;
      return data as Profile;
    } catch {
      return null;
    }
  },

  onAuthStateChange(callback: (user: User | null) => void): () => void {
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      callback(session?.user ?? null);
    });
    return () => data.subscription.unsubscribe();
  },

  async signInWithUsername(
    username: string,
    password: string,
  ): Promise<AuthSignResult> {
    try {
      const email = `${username}@invitation.app`;
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      return { error: null };
    } catch (error) {
      return { error: error as Error };
    }
  },

  async signUpWithUsername(
    username: string,
    password: string,
  ): Promise<AuthSignResult> {
    try {
      const email = `${username}@invitation.app`;
      const { error } = await supabase.auth.signUp({ email, password });
      if (error) throw error;
      return { error: null };
    } catch (error) {
      return { error: error as Error };
    }
  },

  async signOut(): Promise<void> {
    await supabase.auth.signOut();
  },
};
