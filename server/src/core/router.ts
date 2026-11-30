// Framework-agnostic API layer. The same route table runs behind Express (server) and in the browser (demo mode).
import { ZodError, type ZodTypeAny, type z } from 'zod';
import type { Role, User } from '@shared/types';
import type { Store } from './store';

export class HttpError extends Error {
  constructor(public status: number, message: string, public fields?: Record<string, string>) { super(message); }
}
export interface Deps {
  signToken(user: User): string;
  verifyPassword(user: User, password: string): boolean | Promise<boolean>;
  now(): Date;
}
export interface Ctx {
  method: string; path: string; params: Record<string, string>; query: Record<string, string>; body: any;
  user: User | null; store: Store; deps: Deps;
}
export type Handler = (c: Ctx) => unknown | Promise<unknown>;
export interface RouteDef { method: 'GET' | 'POST' | 'PUT' | 'DELETE'; path: string; roles?: Role[]; handler: Handler }
// roles omitted  => public endpoint (no login). roles given => authenticated user with one of those roles.
export const route = (method: RouteDef['method'], path: string, roles: Role[] | undefined, handler: Handler): RouteDef => ({ method, path, roles, handler });

export function parse<S extends ZodTypeAny>(schema: S, data: unknown): z.output<S> {
  const r = schema.safeParse(data ?? {});
  if (r.success) return r.data;
  const fields: Record<string, string> = {};
  for (const i of r.error.issues) { const k = i.path.join('.') || '_'; if (!fields[k]) fields[k] = i.message; }
  throw new HttpError(422, 'Please correct the highlighted fields.', fields);
}

const compiled = new WeakMap<RouteDef[], { re: RegExp; keys: string[]; def: RouteDef }[]>();
function compile(routes: RouteDef[]) {
  let c = compiled.get(routes);
  if (!c) {
    c = routes.map((def) => { const keys: string[] = []; const re = new RegExp('^' + def.path.replace(/:([A-Za-z]+)/g, (_, k) => { keys.push(k); return '([^/]+)'; }) + '/?$'); return { re, keys, def }; });
    compiled.set(routes, c);
  }
  return c;
}
export function match(routes: RouteDef[], method: string, path: string) {
  for (const { re, keys, def } of compile(routes)) {
    if (def.method !== method) continue;
    const m = re.exec(path);
    if (m) return { def, params: Object.fromEntries(keys.map((k, i) => [k, decodeURIComponent(m[i + 1]!)])) };
  }
  return null;
}

export interface ApiRequest { method: string; path: string; query?: Record<string, string>; body?: unknown; token?: string | null }
export interface ApiResponse { status: number; body: any }

export async function dispatch(routes: RouteDef[], req: ApiRequest, store: Store, deps: Deps, authenticate: (token: string | null | undefined, store: Store) => User | null): Promise<ApiResponse> {
  const m = match(routes, req.method.toUpperCase(), req.path);
  if (!m) return { status: 404, body: { error: 'Not found' } };
  try {
    let user: User | null = null;
    if (m.def.roles) {
      user = authenticate(req.token, store);
      if (!user || !user.active) throw new HttpError(401, 'Please sign in to continue.');
      if (!m.def.roles.includes(user.role)) throw new HttpError(403, 'Your role does not have access to this action.');
    } else if (req.token) user = authenticate(req.token, store);
    const ctx: Ctx = { method: req.method, path: req.path, params: m.params, query: req.query ?? {}, body: req.body, user, store, deps };
    const result = await m.def.handler(ctx);
    if (req.method.toUpperCase() !== 'GET') store.commit();
    return { status: (result as any)?.__created ? 201 : 200, body: stripCreated(result) };
  } catch (e) {
    if (e instanceof HttpError) return { status: e.status, body: { error: e.message, fields: e.fields } };
    if (e instanceof ZodError) return { status: 422, body: { error: 'Invalid input', fields: Object.fromEntries(e.issues.map((i) => [i.path.join('.'), i.message])) } };
    console.error(e);
    return { status: 500, body: { error: 'Unexpected server error' } };
  }
}
const stripCreated = (r: any) => (r && typeof r === 'object' && '__created' in r ? (({ __created, ...rest }) => rest)(r) : r);
export const created = <T extends object>(o: T) => ({ ...o, __created: true });
