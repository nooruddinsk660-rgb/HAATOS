import { route, parse, HttpError, type RouteDef, type Ctx } from '../core/router';
import { stallAssignInput, stallStatusInput, inspectionInput } from '@shared/schemas';
import { LABELS, type StallStatus } from '@shared/types';
import { audit, notFound } from '../utils/helpers';
import { activity } from '../core/store';

const find = (c: Ctx) => c.store.db.stalls.find((s) => s.id === c.params.id) ?? (() => { throw notFound('Stall'); })();
const view = (c: Ctx, s: ReturnType<typeof find>) => { const v = s.vendorId ? c.store.db.vendors.find((x) => x.id === s.vendorId) : undefined; return { ...s, vendor: v ? { id: v.id, name: v.name, business: v.business, category: v.category, permitStatus: v.permitStatus, permitRef: v.permitRef, applicationStatus: v.applicationStatus } : undefined }; };
const release = (c: Ctx, s: ReturnType<typeof find>, why: string) => {
  const v = s.vendorId ? c.store.db.vendors.find((x) => x.id === s.vendorId) : undefined;
  if (v && v.stallId === s.id) { v.stallId = undefined; v.block = undefined; v.history.push(activity(c.user!.name, `Released from stall ${s.id}`, why, c.deps.now())); }
  s.vendorId = undefined; s.category = undefined; s.feeRef = undefined;
};

export const stallRoutes: RouteDef[] = [
  route('GET', '/stalls', ['admin', 'supervisor'], (c) => {
    const { db } = c.store; const stalls = db.stalls.map((s) => { const v = s.vendorId ? db.vendors.find((x) => x.id === s.vendorId) : undefined; return { ...s, vendorName: v?.name, business: v?.business }; });
    const counts = Object.fromEntries((Object.keys(LABELS.stall) as StallStatus[]).map((k) => [k, db.stalls.filter((s) => s.status === k).length]));
    return { blocks: db.market.blocks, stalls, counts, facilities: db.facilities.map(({ id, type, name, x, y, status }) => ({ id, type, name, x, y, status })) };
  }),
  route('GET', '/stalls/:id', ['admin', 'supervisor'], (c) => { const s = find(c); return { ...view(c, s), inspections: c.store.db.inspections.filter((i) => i.targetType === 'stall' && i.targetId === s.id).slice(0, 10), history: c.store.db.audit.filter((a) => a.entity === 'stall' && a.entityId === s.id).slice(0, 20) }; }),
  route('POST', '/stalls/:id/assign', ['admin'], (c) => {
    const s = find(c); const { vendorId } = parse(stallAssignInput, c.body); const v = c.store.db.vendors.find((x) => x.id === vendorId); if (!v) throw notFound('Vendor');
    if (s.status === 'occupied' && s.vendorId) throw new HttpError(409, `Stall ${s.id} is already occupied by an active vendor. Release it first.`);
    if (s.status === 'maintenance' || s.status === 'unavailable') throw new HttpError(409, `Stall ${s.id} is ${LABELS.stall[s.status].toLowerCase()} and cannot be allocated.`);
    if (s.status === 'reserved' && s.vendorId && s.vendorId !== v.id) throw new HttpError(409, `Stall ${s.id} is reserved for another applicant pending authorisation.`);
    if (v.applicationStatus !== 'approved' || v.verification !== 'verified') throw new HttpError(409, 'Only approved and verified vendors can be allocated a stall.');
    if (v.stallId && v.stallId !== s.id) throw new HttpError(409, `${v.name} already holds stall ${v.stallId}. Release that stall first.`);
    s.status = 'occupied'; s.vendorId = v.id; s.category = v.category; s.feeRef = 'FEE-STD-2026'; v.stallId = s.id; v.block = s.block; v.updatedAt = c.deps.now().toISOString();
    v.history.push(activity(c.user!.name, `Allocated stall ${s.id}`, undefined, c.deps.now())); audit(c, 'Stall allocated', 'stall', s.id, `${v.id} ${v.name}`); return view(c, s);
  }),
  route('POST', '/stalls/:id/status', ['admin', 'supervisor'], (c) => {
    const s = find(c); const { status, remarks } = parse(stallStatusInput, c.body);
    if (status === s.status) throw new HttpError(409, 'The stall already has this status.');
    if (status === 'occupied') throw new HttpError(409, 'Use “Assign vendor” to occupy a stall.');
    if (c.user!.role === 'supervisor' && !['maintenance', 'unavailable', 'available'].includes(status)) throw new HttpError(403, 'Supervisors can mark stalls under maintenance, unavailable or available. Reservations need an administrator.');
    if (c.user!.role === 'supervisor' && s.status === 'occupied') throw new HttpError(403, 'Only an administrator can release an occupied stall.');
    const prev = s.status; if (s.status === 'occupied') release(c, s, remarks); s.status = status; if (status === 'available') { s.vendorId = undefined; s.category = undefined; } s.note = status === 'maintenance' || status === 'unavailable' ? remarks : undefined;
    audit(c, `Stall status ${LABELS.stall[prev]} → ${LABELS.stall[status]}`, 'stall', s.id, remarks); return view(c, s);
  }),
  route('POST', '/stalls/:id/inspection', ['admin', 'supervisor'], (c) => {
    const s = find(c); const { notes } = parse(inspectionInput, c.body); const at = c.deps.now().toISOString();
    c.store.db.inspections.unshift({ id: c.store.next('INS'), targetType: 'stall', targetId: s.id, at, by: c.user!.name, notes }); s.lastInspection = at; audit(c, 'Stall inspection recorded', 'stall', s.id, notes); return view(c, s);
  }),
];
