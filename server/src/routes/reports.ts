import { route, parse, HttpError, created, type RouteDef, type Ctx } from '../core/router';
import { publicReportInput, assignInput, reportStatusInput } from '@shared/schemas';
import { LABELS, type Priority, type Report, type ReportCategory, type ReportStatus } from '@shared/types';
import { audit, notFound, page } from '../utils/helpers';
import { OPEN } from '../services/analytics';

const find = (c: Ctx) => c.store.db.reports.find((r) => r.id === c.params.id) ?? (() => { throw notFound('Report'); })();
const PRIORITY: Record<ReportCategory, Priority> = { broken_lighting: 'medium', water_shortage: 'high', unclean_toilet: 'medium', waste_accumulation: 'low', blocked_drainage: 'high', damaged_walkway: 'medium', accessibility: 'high', other: 'low' };
// Allowed lifecycle transitions. Admin-only moves are enforced below.
const NEXT: Record<ReportStatus, ReportStatus[]> = { reported: ['assigned', 'rejected'], assigned: ['in_progress', 'rejected', 'resolved'], in_progress: ['resolved', 'assigned'], resolved: ['reopened'], reopened: ['assigned', 'in_progress', 'resolved', 'rejected'], rejected: ['reopened'] };
const ADMIN_ONLY = new Set<string>(['resolved>reopened', 'rejected>reopened']);

function withFacility(c: Ctx, r: Report) { const f = c.store.db.facilities.find((x) => x.id === r.facilityId); return { ...r, facilityName: f?.name, facilityType: f?.type, ageDays: Math.floor((c.deps.now().getTime() - new Date(r.createdAt).getTime()) / 86400000) }; }
function transition(c: Ctx, r: Report, to: ReportStatus, remarks?: string) {
  const from = r.status; const at = c.deps.now().toISOString();
  if (!NEXT[from].includes(to)) throw new HttpError(409, `A report cannot move from ${LABELS.report[from]} to ${LABELS.report[to]}.`);
  if (ADMIN_ONLY.has(`${from}>${to}`) && c.user!.role !== 'admin') throw new HttpError(403, 'Only an administrator can reopen a closed report.');
  if (to === 'resolved' && (!remarks || remarks.trim().length < 5)) throw new HttpError(422, 'Completion remarks are required before resolving.', { remarks: 'Describe the work completed' });
  if (to === 'rejected' && (!remarks || remarks.trim().length < 5)) throw new HttpError(422, 'Please explain why the report is rejected.', { remarks: 'An explanation is required' });
  if (to === 'reopened' && (!remarks || remarks.trim().length < 5)) throw new HttpError(422, 'Say why the report is reopened.', { remarks: 'A reason is required' });
  if ((to === 'assigned' || to === 'in_progress') && !r.assignedTo) throw new HttpError(409, 'Assign the report to someone first.');
  r.status = to; r.updatedAt = at; r.timeline.push({ at, by: c.user!.name, from, to, remarks });
  if (to === 'resolved') r.resolutionRemarks = remarks; if (to === 'reopened') r.resolutionRemarks = undefined;
  const fac = c.store.db.facilities.find((f) => f.id === r.facilityId);
  if (fac) { const stillOpen = c.store.db.reports.some((x) => x.facilityId === fac.id && OPEN.includes(x.status)); if (stillOpen && fac.status === 'operational') fac.status = 'needs_attention'; if (!stillOpen && fac.status === 'needs_attention') fac.status = 'operational'; }
  audit(c, `Report ${LABELS.report[from]} → ${LABELS.report[to]}`, 'report', r.id, remarks);
}

export const reportRoutes: RouteDef[] = [
  route('GET', '/reports', ['admin', 'supervisor'], (c) => {
    const { status, priority, category, facilityId, assignedTo, q = '', sort = 'createdAt', dir = 'desc' } = c.query; const open = c.query.open === '1';
    let rows = c.store.db.reports.filter((r) => (!status || r.status === status) && (!open || OPEN.includes(r.status)) && (!priority || r.priority === priority) && (!category || r.category === category) && (!facilityId || r.facilityId === facilityId) && (!assignedTo || r.assignedTo === assignedTo) && (!q || (r.tracking + r.id + r.description).toLowerCase().includes(q.toLowerCase()))).map((r) => withFacility(c, r));
    rows = rows.sort((a: any, b: any) => (String(a[sort]) > String(b[sort]) ? 1 : -1) * (dir === 'asc' ? 1 : -1)); return page(rows, c);
  }),
  route('GET', '/reports-stats', ['admin', 'supervisor'], (c) => {
    const rs = c.store.db.reports; const open = rs.filter((r) => OPEN.includes(r.status)); const resolved = rs.filter((r) => r.status === 'resolved');
    const hrs = resolved.map((r) => (new Date(r.updatedAt).getTime() - new Date(r.createdAt).getTime()) / 3600000);
    const people: Record<string, number> = {}; open.forEach((r) => r.assignedTo && (people[r.assignedTo] = (people[r.assignedTo] ?? 0) + 1));
    return { open: open.length, resolved: resolved.length, resolutionRate: open.length + resolved.length ? Math.round((resolved.length / (open.length + resolved.length)) * 100) : 100, avgResolutionHours: hrs.length ? Math.round(hrs.reduce((a, b) => a + b, 0) / hrs.length) : 0,
      priority: (['high', 'medium', 'low'] as const).map((p) => ({ priority: p, count: open.filter((r) => r.priority === p).length })), assignees: Object.entries(people).map(([name, count]) => ({ name, count })), oldestOpenDays: open.length ? Math.max(...open.map((r) => withFacility(c, r).ageDays)) : 0 };
  }),
  route('GET', '/reports/:id', ['admin', 'supervisor'], (c) => withFacility(c, find(c))),
  route('POST', '/reports/:id/assign', ['admin', 'supervisor'], (c) => {
    const r = find(c); const d = parse(assignInput, c.body); if (['resolved', 'rejected'].includes(r.status)) throw new HttpError(409, 'Closed reports cannot be assigned. Reopen first.');
    r.assignedTo = d.assignedTo; if (d.priority) r.priority = d.priority;
    if (r.status === 'reported' || r.status === 'reopened') transition(c, r, 'assigned', `Assigned to ${d.assignedTo}`); else audit(c, 'Report reassigned', 'report', r.id, d.assignedTo);
    return withFacility(c, r);
  }),
  route('POST', '/reports/:id/status', ['admin', 'supervisor'], (c) => { const r = find(c); const d = parse(reportStatusInput, c.body); transition(c, r, d.status, d.remarks); return withFacility(c, r); }),
  // ----- public (no account needed) -----
  route('POST', '/public/reports', undefined, (c) => {
    const d = parse(publicReportInput, c.body); const f = c.store.db.facilities.find((x) => x.id === d.facilityId); if (!f) throw notFound('Facility');
    const at = c.deps.now().toISOString(); let tracking = ''; do { tracking = `HT-${100000 + Math.floor(Math.random() * 899999)}`; } while (c.store.db.reports.some((r) => r.tracking === tracking));
    const r: Report = { id: c.store.next('RPT'), tracking, facilityId: f.id, category: d.category, description: d.description, photo: d.photo, reporterContact: d.reporterContact, priority: PRIORITY[d.category], status: 'reported', createdAt: at, updatedAt: at, reporter: c.user?.role === 'vendor' ? 'vendor' : 'public', timeline: [{ at, by: c.user?.name ?? 'Public visitor', from: null, to: 'reported', remarks: 'Report submitted' }] };
    c.store.db.reports.unshift(r); if (f.status === 'operational') f.status = 'needs_attention';
    c.store.db.notifications.unshift({ id: c.store.next('N'), at, text: `New report ${tracking}: ${LABELS.reportCategory[d.category]} at ${f.name}`, link: `/admin/reports/${r.id}` }); c.store.db.notifications.length = Math.min(c.store.db.notifications.length, 30);
    audit(c, 'Public report submitted', 'report', r.id, `${tracking} · ${f.name}`); return created({ tracking, status: r.status, facility: f.name });
  }),
  route('GET', '/public/reports/:tracking', undefined, (c) => {
    const r = c.store.db.reports.find((x) => x.tracking === c.params.tracking.toUpperCase()); if (!r) throw notFound('Report');
    const f = c.store.db.facilities.find((x) => x.id === r.facilityId);
    return { tracking: r.tracking, status: r.status, category: r.category, facility: f?.name, createdAt: r.createdAt, updatedAt: r.updatedAt, timeline: r.timeline.map((t) => ({ at: t.at, to: t.to, remarks: t.to === 'reported' ? undefined : t.remarks })), resolutionRemarks: r.resolutionRemarks };
  }),
];
