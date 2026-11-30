import { route, parse, type RouteDef, type Ctx } from '../core/router';
import { facilityStatusInput, inspectionInput } from '@shared/schemas';
import { LABELS } from '@shared/types';
import { audit, notFound } from '../utils/helpers';
import { OPEN } from '../services/analytics';

const find = (c: Ctx) => c.store.db.facilities.find((f) => f.id === c.params.id) ?? (() => { throw notFound('Facility'); })();
export const facilityRoutes: RouteDef[] = [
  route('GET', '/facilities', ['admin', 'supervisor'], (c) => {
    const { type, status, q = '' } = c.query; const { db } = c.store;
    return db.facilities.filter((f) => (!type || f.type === type) && (!status || f.status === status) && (!q || (f.name + f.id).toLowerCase().includes(q.toLowerCase())))
      .map((f) => ({ ...f, typeLabel: LABELS.facility[f.type], openReports: db.reports.filter((r) => r.facilityId === f.id && OPEN.includes(r.status)).length }));
  }),
  route('GET', '/facilities/:id', ['admin', 'supervisor'], (c) => {
    const f = find(c); const { db } = c.store;
    return { ...f, typeLabel: LABELS.facility[f.type], reports: db.reports.filter((r) => r.facilityId === f.id).slice(0, 15), maintenance: db.expenses.filter((e) => e.facilityId === f.id), inspections: db.inspections.filter((i) => i.targetType === 'facility' && i.targetId === f.id).slice(0, 10) };
  }),
  route('POST', '/facilities/:id/status', ['admin', 'supervisor'], (c) => { const f = find(c); const d = parse(facilityStatusInput, c.body); const prev = f.status; f.status = d.status; audit(c, `Facility status ${prev} → ${d.status}`, 'facility', f.id, d.remarks); return f; }),
  route('POST', '/facilities/:id/inspection', ['admin', 'supervisor'], (c) => { const f = find(c); const { notes } = parse(inspectionInput, c.body); const at = c.deps.now().toISOString(); c.store.db.inspections.unshift({ id: c.store.next('INS'), targetType: 'facility', targetId: f.id, at, by: c.user!.name, notes }); f.lastInspection = at; audit(c, 'Facility inspection recorded', 'facility', f.id, notes); return f; }),
  route('GET', '/public/facilities/:id', undefined, (c) => { const f = find(c); return { id: f.id, name: f.name, type: f.type, typeLabel: LABELS.facility[f.type], status: f.status, market: c.store.db.market.name }; }),
];
