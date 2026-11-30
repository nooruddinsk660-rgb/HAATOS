import type { User } from '@shared/types';
import type { Store } from './store';
// Token scheme used by the browser demo ("local.<userId>"). The Express adapter uses signed JWTs instead.
export function authenticateLocal(token: string | null | undefined, store: Store): User | null {
  if (!token?.startsWith('local.')) return null;
  return store.db.users.find((u) => u.id === token.slice(6)) ?? null;
}
