// Browser-only API used by the single-file demo build. Runs the exact same route table as the Express server, backed by localStorage.
import { Store, type Db } from '@server/core/store';
import { dispatch, type Deps } from '@server/core/router';
import { authenticateLocal } from '@server/core/auth';
import { routes } from '@server/routes';
import { createSeed } from '@server/seed';

const KEY = 'haatos-demo-db-v1';
let store: Store | null = null;
function init() {
  if (store) return store;
  let db: Db | null = null;
  try { const raw = localStorage.getItem(KEY); if (raw) db = JSON.parse(raw); } catch { /* ignore */ }
  let timer: ReturnType<typeof setTimeout> | undefined;
  store = new Store(db ?? createSeed(new Date()), (d) => { clearTimeout(timer); timer = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch { /* storage full or blocked */ } }, 400); });
  return store;
}
const deps: Deps = { signToken: (u) => `local.${u.id}`, verifyPassword: (_u, pw) => pw === 'Haatos@Demo1', now: () => new Date() };
export async function localRequest(method: string, path: string, query: Record<string, string>, body: unknown, token: string | null) {
  await new Promise((r) => setTimeout(r, 25));
  return dispatch(routes, { method, path, query, body, token }, init(), deps, authenticateLocal);
}
export function resetDemo() { try { localStorage.removeItem(KEY); } catch { /* ignore */ } store = null; }
