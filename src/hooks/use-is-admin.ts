import { useAuth } from '@/contexts/AuthContext';

/**
 * 管理员权限检查 Hook
 *
 * 已登录用户即视为管理员（无需额外权限检查）。
 * 此 hook 为平台无关实现，不依赖任何特定后端。
 */
export function useIsAdmin(): boolean {
  const { user } = useAuth();
  return !!user;
}
