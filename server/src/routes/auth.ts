import { route, parse, HttpError, type RouteDef } from '../core/router';
import { loginSchema } from '@shared/schemas';
import { toPublicUser } from '../utils/helpers';
import { audit } from '../utils/helpers';

export const authRoutes: RouteDef[] = [
  route('POST', '/auth/login', undefined, async (c) => {
    const { email, password } = parse(loginSchema, c.body);
    const u = c.store.db.users.find((x) => x.email.toLowerCase() === email.toLowerCase());
    if (!u || !u.active || !(await c.deps.verifyPassword(u, password))) throw new HttpError(401, 'Incorrect email or password.');
    u.lastLogin = c.deps.now().toISOString();
    c.user = u; audit(c, 'Signed in', 'user', u.id);
    return { token: c.deps.signToken(u), user: toPublicUser(u) };
  }),
  route('GET', '/auth/demo-accounts', undefined, (c) => (c.store.db.market.settings.demoMode ? c.store.db.users.filter((u) => u.active).map((u) => ({ name: u.name, email: u.email, role: u.role })) : [])),
  route('GET', '/me', ['admin', 'supervisor', 'vendor'], (c) => toPublicUser(c.user!)),
];
