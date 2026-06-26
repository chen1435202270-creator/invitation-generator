import InvitationPage from './pages/InvitationPage';
import type { ReactNode } from 'react';

export interface RouteConfig {
  name: string;
  path: string;
  element: ReactNode;
  visible?: boolean;
  public?: boolean;
}

export const routes: RouteConfig[] = [
  {
    name: '智能批量邀请函生成器',
    path: '/',
    element: <InvitationPage />,
    public: true,
  }
];
