import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Role, User } from '@shared/types';
import { api, getToken, setToken } from '@/services/api';

type AuthUser = Omit<User, 'passwordHash'>;
interface AuthCtx { user: AuthUser | null; loading: boolean; login: (email: string, password: string) => Promise<AuthUser>; logout: () => void }
const Ctx = createContext<AuthCtx>(null!);
export const homeFor = (r: Role) => (r === 'vendor' ? '/vendor' : '/admin');
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null); const [loading, setLoading] = useState(!!getToken());
  useEffect(() => { if (!getToken()) return; api.get<AuthUser>('/me').then(setUser).catch(() => setToken(null)).finally(() => setLoading(false)); }, []);
  const login = async (email: string, password: string) => { const r = await api.post<{ token: string; user: AuthUser }>('/auth/login', { email, password }); setToken(r.token); setUser(r.user); return r.user; };
  const logout = () => { setToken(null); setUser(null); };
  return <Ctx.Provider value={{ user, loading, login, logout }}>{children}</Ctx.Provider>;
}
export const useAuth = () => useContext(Ctx);
