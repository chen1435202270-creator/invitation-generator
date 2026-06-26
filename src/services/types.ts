// ──────────────────────────────────────────
// 服务抽象层 — 平台无关接口定义
// 通过环境变量切换实现，支持任意托管平台一键部署
// ──────────────────────────────────────────

import type { User } from '@supabase/supabase-js';
import type { Profile } from '@/types/types';

// ── Auth 服务接口 ──────────────────────────

export interface AuthSignResult {
  error: Error | null;
}

export interface AuthService {
  /** 服务标识名，用于日志和调试 */
  readonly name: string;

  /** 获取当前登录用户 (null = 未登录) */
  getUser(): Promise<User | null>;

  /** 获取用户 Profile */
  getProfile(userId: string): Promise<Profile | null>;

  /** 订阅认证状态变化，返回取消订阅函数 */
  onAuthStateChange(callback: (user: User | null) => void): () => void;

  /** 用户名+密码登录 */
  signInWithUsername(username: string, password: string): Promise<AuthSignResult>;

  /** 用户名+密码注册 */
  signUpWithUsername(username: string, password: string): Promise<AuthSignResult>;

  /** 退出登录 */
  signOut(): Promise<void>;
}

// ── 服务配置 ──────────────────────────────

/** 从环境变量读取当前选择的服务提供者 */
export function getAuthProvider(): string {
  return import.meta.env.VITE_AUTH_PROVIDER ?? 'none';
}

export function getStorageProvider(): string {
  return import.meta.env.VITE_STORAGE_PROVIDER ?? 'none';
}
