// ──────────────────────────────────────────
// 服务工厂 — 根据环境变量选择服务实现
//
// 环境变量:
//   VITE_AUTH_PROVIDER = "none" | "supabase"   (默认: "none")
// ──────────────────────────────────────────

import type { AuthService } from './types';
import { getAuthProvider } from './types';
import { noneAuth } from './auth/none';

// 懒加载 auth 服务实例 (仅在使用时加载对应实现)
let _auth: AuthService | null = null;

export function getAuthService(): AuthService {
  if (_auth) return _auth;

  const provider = getAuthProvider();

  switch (provider) {
    case 'supabase': {
      // 动态导入 — 仅 Supabase 用户加载其依赖
      const { supabaseAuth } = require('./auth/supabase');
      _auth = supabaseAuth;
      break;
    }
    default:
      _auth = noneAuth;
  }

  if (import.meta.env.DEV) {
    console.log(`[Services] Auth provider: ${provider}`);
  }

  return _auth;
}

/** 重置服务实例 (用于测试或运行时切换) */
export function resetServices(): void {
  _auth = null;
}
