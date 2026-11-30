import type { Ctx } from '../core/router';
import { HttpError } from '../core/router';
import type { AuditEntry, User, Vendor } from '@shared/types';

export function audit(c: Ctx, action: string, entity: string, entityId: string, detail?: string) {
  const u = c.user;
  const e: AuditEntry = { id: c.store.next('AUD', 6), at: c.deps.now().toISOString(), userId: u?.id ?? 'public', userName: u?.name ?? 'Public visitor', role: u?.role ?? 'public', action, entity, entityId, detail };
  c.store.db.audit.unshift(e);
  if (c.store.db.audit.length > 3000) c.store.db.audit.length = 3000;
  return e;
}
export const notFound = (what: string) => new HttpError(404, `${what} not found`);
export function page<T>(rows: T[], c: Ctx, defaultSize = 25) {
  const size = Math.min(100, Math.max(1, Number(c.query.pageSize) || defaultSize)); const p = Math.max(1, Number(c.query.page) || 1);
  return { items: rows.slice((p - 1) * size, p * size), total: rows.length, page: p, pageSize: size };
}
export function toPublicUser(u: User): Omit<User, 'passwordHash'> { const { passwordHash, ...rest } = u; return rest; }
// Vendor data that may be shown to the public. Never exposes contact details unless the vendor explicitly allowed it.
export function toPublicVendor(v: Vendor, c: Ctx) {
  const stall = v.stallId ? c.store.db.stalls.find((s) => s.id === v.stallId) : undefined;
  return { id: v.id, business: v.business, category: v.category, products: v.products, description: v.description, schedule: v.schedule, stallId: v.stallId, block: v.block, stallStatus: stall?.status, providerId: v.providerId, contact: v.contactPublic ? v.contactMasked : undefined, synthetic: true as const };
}
export const isStaff = (u: User | null) => !!u && (u.role === 'admin' || u.role === 'supervisor');
export const q = (c: Ctx, k: string) => (c.query[k] ?? '').trim();
