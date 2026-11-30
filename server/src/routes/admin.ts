import { route, parse, HttpError, created, type RouteDef } from '../core/router';
import { z } from 'zod';
import { userRoleInput, settingsInput } from '@shared/schemas';
import { audit, notFound, page, toPublicUser } from '../utils/helpers';
import { toCSV, inRange, fmtDateTime } from '@shared/util';

export const adminRoutes: RouteDef[] = [
  route('GET', '/market', ['admin', 'supervisor', 'vendor'], (c) => c.store.db.market),
  route('GET', '/users', ['admin'], (c) => c.store.db.users.map(toPublicUser)),
  route('POST', '/users/:id/role', ['admin'], (c) => {
    const u = c.store.db.users.find((x) => x.id === c.params.id); if (!u) throw notFound('User'); const d = parse(userRoleInput, c.body);
    if (u.id === c.user!.id && (d.role !== 'admin' || d.active === false)) throw new HttpError(409, 'You cannot remove your own administrator access.');
    const admins = c.store.db.users.filter((x) => x.role === 'admin' && x.active);
    if (u.role === 'admin' && admins.length === 1 && (d.role !== 'admin' || d.active === false)) throw new HttpError(409, 'At least one active administrator is required.');
    if (d.role === 'vendor' && !u.vendorId) throw new HttpError(409, 'Vendor access needs a linked vendor record.');
    const prev = `${u.role}${u.active ? '' : ' (inactive)'}`; u.role = d.role; if (d.active !== undefined) u.active = d.active; audit(c, 'User access changed', 'user', u.id, `${prev} → ${u.role}${u.active ? '' : ' (inactive)'}`); return toPublicUser(u);
  }),
  route('GET', '/audit', ['admin'], (c) => {
    const { q = '', entity, role, from, to } = c.query; const rows = c.store.db.audit.filter((a) => (!q || (a.action + a.detail + a.entityId + a.userName).toLowerCase().includes(q.toLowerCase())) && (!entity || a.entity === entity) && (!role || a.role === role) && inRange(a.at, from, to));
    if (c.query.csv === '1') return { filename: 'audit-log.csv', csv: toCSV(['When', 'User', 'Role', 'Action', 'Entity', 'ID', 'Detail'], rows.map((a) => [fmtDateTime(a.at), a.userName, a.role, a.action, a.entity, a.entityId, a.detail])) };
    return page(rows, c, 30);
  }),
  route('GET', '/settings', ['admin'], (c) => c.store.db.market),
  route('PUT', '/settings', ['admin'], (c) => { const d = parse(settingsInput, c.body); Object.assign(c.store.db.market.settings, d); audit(c, 'Settings changed', 'settings', 'market', JSON.stringify(d)); return c.store.db.market; }),
  route('GET', '/notifications', ['admin', 'supervisor'], (c) => c.store.db.notifications.slice(0, 10)),
  route('POST', '/events', ['admin'], (c) => { const d = parse(z.object({ title: z.string().trim().min(3).max(90), date: z.string().refine((v) => !Number.isNaN(Date.parse(v)), 'Enter a valid date'), location: z.string().trim().min(2).max(90), description: z.string().trim().max(300).default('') }), c.body); const e = { id: c.store.next('EVT', 3), ...d, date: new Date(d.date).toISOString() }; c.store.db.events.push(e); audit(c, 'Event added', 'event', e.id, e.title); return created(e); }),
  route('DELETE', '/events/:id', ['admin'], (c) => { const i = c.store.db.events.findIndex((x) => x.id === c.params.id); if (i < 0) throw notFound('Event'); const [e] = c.store.db.events.splice(i, 1); audit(c, 'Event removed', 'event', e!.id, e!.title); return { ok: true }; }),
  route('POST', '/notices', ['admin'], (c) => { const d = parse(z.object({ title: z.string().trim().min(3).max(90), body: z.string().trim().min(5).max(500) }), c.body); const n = { id: c.store.next('NTC', 3), ...d, date: c.deps.now().toISOString() }; c.store.db.notices.unshift(n); audit(c, 'Notice published', 'notice', n.id, n.title); return created(n); }),
  route('DELETE', '/notices/:id', ['admin'], (c) => { const i = c.store.db.notices.findIndex((x) => x.id === c.params.id); if (i < 0) throw notFound('Notice'); const [n] = c.store.db.notices.splice(i, 1); audit(c, 'Notice removed', 'notice', n!.id, n!.title); return { ok: true }; }),
  route('GET', '/grievances', ['admin', 'supervisor'], (c) => c.store.db.grievances.map((g) => ({ ...g, vendorName: c.store.db.vendors.find((v) => v.id === g.vendorId)?.name }))),
  route('POST', '/grievances/:id/respond', ['admin', 'supervisor'], (c) => { const g = c.store.db.grievances.find((x) => x.id === c.params.id); if (!g) throw notFound('Grievance'); const d = parse(z.object({ status: z.enum(['open', 'in_review', 'closed']), response: z.string().trim().max(500).optional() }), c.body); if (d.status === 'closed' && !d.response) throw new HttpError(422, 'A response is required to close a grievance.', { response: 'Add a response' }); g.status = d.status; if (d.response) g.response = d.response; audit(c, `Grievance ${d.status}`, 'grievance', g.id, d.response); return g; }),
];
