import { route, parse, HttpError, created, type RouteDef, type Ctx } from '../core/router';
import { grievanceInput, experienceInput, bookingStatusInput } from '@shared/schemas';
import { z } from 'zod';
import type { Experience, Provider } from '@shared/types';
import { audit, notFound } from '../utils/helpers';
import { activity } from '../core/store';
import { setBooking } from './culture';
import { addDays } from '@shared/util';

const V = ['vendor'] as ('vendor')[];
const mine = (c: Ctx) => c.store.db.vendors.find((v) => v.id === c.user!.vendorId) ?? (() => { throw notFound('Vendor record'); })();
const listingInput = z.object({ description: z.string().trim().max(400).optional(), products: z.preprocess((v) => (typeof v === 'string' ? v.split(',').map((x) => x.trim()).filter(Boolean) : v), z.array(z.string().max(60)).max(15)).optional(), schedule: z.string().trim().max(80).optional(), listPublic: z.boolean().optional(), contactPublic: z.boolean().optional() });

export const vendorPortalRoutes: RouteDef[] = [
  route('GET', '/vendor/me', V, (c) => {
    const { db } = c.store; const v = mine(c); const { contactHash, ...vendor } = v; const stall = v.stallId ? db.stalls.find((s) => s.id === v.stallId) : undefined;
    const fee = db.fees.find((f) => f.category === 'stall_fee' && f.approval === 'approved' && stall && ((f.applies.includes('A–D') && 'ABCD'.includes(stall.block)) || (f.applies.includes('E–F') && 'EF'.includes(stall.block))));
    const days = v.permitExpiry ? Math.ceil((new Date(v.permitExpiry).getTime() - c.deps.now().getTime()) / 86400000) : null;
    const reminders: { level: 'info' | 'warning' | 'danger'; text: string }[] = [];
    if (v.permitStatus === 'expired') reminders.push({ level: 'danger', text: 'Your permit has expired. Please contact the market office to renew.' });
    else if (days !== null && days <= 30) reminders.push({ level: 'warning', text: `Your permit is due for renewal in ${Math.max(days, 0)} days.` });
    const provider = v.providerId ? db.providers.find((p) => p.id === v.providerId) : undefined;
    const exps = provider ? db.experiences.filter((e) => e.providerId === provider.id) : [];
    const bookings = db.bookings.filter((b) => exps.some((e) => e.id === b.experienceId)).map((b) => ({ id: b.id, experience: exps.find((e) => e.id === b.experienceId)?.name, date: b.date, party: b.party, status: b.status, visitorName: b.visitorName, note: b.note }));
    return { vendor, stall, feeSchedule: fee ? { name: fee.name, amount: fee.amount, unit: fee.unit, authRef: fee.authRef } : null, receipts: db.receipts.filter((r) => r.vendorId === v.id).slice(0, 12), reminders,
      grievances: db.grievances.filter((g) => g.vendorId === v.id), notices: db.notices.slice(0, 3), provider, experiences: exps, bookings, demoMode: db.market.settings.demoMode };
  }),
  route('PUT', '/vendor/listing', V, (c) => { const v = mine(c); if (v.applicationStatus !== 'approved') throw new HttpError(409, 'Your listing can be edited after your application is approved.'); const d = parse(listingInput, c.body); Object.assign(v, d); v.updatedAt = c.deps.now().toISOString(); v.history.push(activity(c.user!.name, 'Listing updated by vendor', Object.keys(d).join(', '), c.deps.now())); audit(c, 'Vendor listing updated', 'vendor', v.id, Object.keys(d).join(', ')); return { ok: true }; }),
  route('POST', '/vendor/grievances', V, (c) => { const v = mine(c); const d = parse(grievanceInput, c.body); const g = { id: c.store.next('GRV'), vendorId: v.id, ...d, status: 'open' as const, createdAt: c.deps.now().toISOString() }; c.store.db.grievances.unshift(g); audit(c, 'Grievance submitted', 'grievance', g.id, d.subject); return created(g); }),
  route('POST', '/vendor/experience-requests', V, (c) => {
    const v = mine(c); const d = parse(experienceInput.extend({ providerId: z.string().optional() }), c.body); let provider: Provider | undefined = v.providerId ? c.store.db.providers.find((p) => p.id === v.providerId) : undefined;
    if (!provider) { provider = { id: c.store.next('PRV', 3), name: v.name, craft: d.category as any, story: '', history: '', materials: '', methods: '', significance: '', languages: d.languages, consent: { profile: false, photo: false, audio: false }, approved: false, vendorId: v.id }; c.store.db.providers.push(provider); v.providerId = provider.id; }
    const e: Experience = { id: c.store.next('EXP-C', 3), ...(d as any), providerId: provider.id, approved: false }; c.store.db.experiences.push(e); audit(c, 'Experience proposed by vendor', 'experience', e.id, e.name); return created({ id: e.id, message: 'Submitted. A coordinator will review it and ask for consent details before it is published.' });
  }),
  route('POST', '/vendor/bookings/:id/status', V, (c) => {
    const v = mine(c); const b = c.store.db.bookings.find((x) => x.id === c.params.id); if (!b) throw notFound('Booking'); const e = c.store.db.experiences.find((x) => x.id === b.experienceId);
    if (!e || !v.providerId || e.providerId !== v.providerId) throw new HttpError(403, 'This request belongs to another host.'); const d = parse(bookingStatusInput, c.body); if (!['accepted', 'declined', 'completed'].includes(d.status)) throw new HttpError(403, 'Hosts can accept, decline or complete requests.'); return setBooking(c, b, d.status, d.remarks);
  }),
];
void addDays;
