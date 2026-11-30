import { route, parse, HttpError, created, type RouteDef, type Ctx } from '../core/router';
import { bookingInput, bookingStatusInput, experienceInput, providerInput, inviteInput } from '@shared/schemas';
import type { Booking, BookingStatus, Experience, Provider } from '@shared/types';
import { audit, notFound } from '../utils/helpers';
import { activity } from '../core/store';
import { addDays } from '@shared/util';

const pub = ['admin', 'supervisor'] as ('admin' | 'supervisor')[]; const adm = ['admin'] as ('admin')[];
// Artisan stories are shown only with the artisan's recorded consent.
export function publicProvider(p: Provider) {
  const c = p.consent; return { id: p.id, name: p.name, craft: p.craft, languages: p.languages, consent: { photo: c.photo, audio: c.audio },
    story: c.profile ? { story: p.story, history: p.history, materials: p.materials, methods: p.methods, significance: p.significance } : null };
}
function seatsTaken(c: Ctx, expId: string, date: string) { const d = new Date(date).toDateString(); return c.store.db.bookings.filter((b) => b.experienceId === expId && b.status === 'accepted' && new Date(b.date).toDateString() === d).reduce((a, b) => a + b.party, 0); }
const exp = (c: Ctx, e: Experience) => { const p = c.store.db.providers.find((x) => x.id === e.providerId); return { ...e, provider: p ? publicProvider(p) : undefined }; };
const BOOK_NEXT: Record<BookingStatus, BookingStatus[]> = { pending: ['accepted', 'declined', 'cancelled'], accepted: ['completed', 'cancelled'], declined: [], cancelled: [], completed: [] };
export function setBooking(c: Ctx, b: Booking, to: BookingStatus, remarks?: string) {
  if (!BOOK_NEXT[b.status].includes(to)) throw new HttpError(409, `A ${b.status} request cannot become ${to}.`);
  if (to === 'declined' && !remarks) throw new HttpError(422, 'Please give a reason for declining.', { remarks: 'A reason is required' });
  const e = c.store.db.experiences.find((x) => x.id === b.experienceId);
  if (to === 'accepted' && e && seatsTaken(c, e.id, b.date) + b.party > e.capacity) throw new HttpError(409, 'Not enough capacity on that date to accept this request.');
  if (to === 'completed' && new Date(b.date) > addDays(c.deps.now(), 1)) throw new HttpError(409, 'A booking can be completed only on or after its date.');
  b.history.push(activity(c.user!.name, `Status: ${b.status} → ${to}`, remarks, c.deps.now())); b.status = to; audit(c, `Booking ${to}`, 'booking', b.id, remarks); return b;
}

export const cultureRoutes: RouteDef[] = [
  // ----- public -----
  route('GET', '/culture/experiences', undefined, (c) => {
    const { category, q = '' } = c.query; const now = c.deps.now();
    return c.store.db.experiences.filter((e) => e.approved && (!category || e.category === category) && (!q || (e.name + e.description + e.category).toLowerCase().includes(q.toLowerCase()))).map((e) => ({ ...exp(c, e), nextDate: e.availableDates.find((d) => new Date(d) >= now) }));
  }),
  route('GET', '/culture/experiences/:id', undefined, (c) => { const e = c.store.db.experiences.find((x) => x.id === c.params.id && x.approved); if (!e) throw notFound('Experience'); return { ...exp(c, e), dates: e.availableDates.filter((d) => new Date(d) >= addDays(c.deps.now(), -1)).map((d) => ({ date: d, seatsLeft: e.capacity - seatsTaken(c, e.id, d) })) }; }),
  route('GET', '/culture/providers', undefined, (c) => c.store.db.providers.filter((p) => p.approved).map(publicProvider)),
  route('GET', '/culture/providers/:id', undefined, (c) => { const p = c.store.db.providers.find((x) => x.id === c.params.id && x.approved); if (!p) throw notFound('Provider'); return { ...publicProvider(p), experiences: c.store.db.experiences.filter((e) => e.providerId === p.id && e.approved).map((e) => ({ id: e.id, name: e.name, durationMins: e.durationMins, price: e.price })) }; }),
  route('POST', '/culture/bookings', undefined, (c) => {
    const d = parse(bookingInput, c.body); const e = c.store.db.experiences.find((x) => x.id === d.experienceId && x.approved); if (!e) throw notFound('Experience');
    if (!e.availableDates.some((x) => new Date(x).toDateString() === new Date(d.date).toDateString())) throw new HttpError(409, 'That date is not offered for this experience.', { date: 'Choose one of the listed dates' });
    if (d.party > e.capacity - seatsTaken(c, e.id, d.date)) throw new HttpError(409, 'There is not enough space on that date. Please choose another date or a smaller group.', { party: 'Exceeds available seats' });
    const at = c.deps.now().toISOString(); const b: Booking = { id: c.store.next('BKG'), experienceId: e.id, visitorName: d.visitorName, visitorContact: d.visitorContact, date: new Date(d.date).toISOString(), party: d.party, status: 'pending', note: d.note, createdAt: at, history: [{ at, by: 'Visitor', action: 'Booking requested' }] };
    c.store.db.bookings.unshift(b); audit(c, 'Booking requested', 'booking', b.id, e.name);
    return created({ id: b.id, status: b.status, experience: e.name, date: b.date, price: e.price ?? null, message: 'Your request has been received. It is not confirmed until the host accepts it.' });
  }),
  route('GET', '/culture/bookings/:id', undefined, (c) => { const b = c.store.db.bookings.find((x) => x.id === c.params.id); if (!b) throw notFound('Booking'); const e = c.store.db.experiences.find((x) => x.id === b.experienceId); return { id: b.id, status: b.status, experience: e?.name, date: b.date, party: b.party, history: b.history.map((h) => ({ at: h.at, action: h.action, remarks: h.remarks })) }; }),
  // ----- coordinators -----
  route('GET', '/culture/admin/experiences', pub, (c) => c.store.db.experiences.map((e) => ({ ...exp(c, e), bookings: c.store.db.bookings.filter((b) => b.experienceId === e.id).length }))),
  route('POST', '/culture/admin/experiences', adm, (c) => { const d = parse(experienceInput, c.body); if (!c.store.db.providers.some((p) => p.id === d.providerId)) throw notFound('Provider'); const e: Experience = { id: c.store.next('EXP-C', 3), ...(d as any), approved: false }; c.store.db.experiences.unshift(e); audit(c, 'Experience drafted', 'experience', e.id, e.name); return created(e); }),
  route('POST', '/culture/admin/experiences/:id/approve', adm, (c) => {
    const e = c.store.db.experiences.find((x) => x.id === c.params.id); if (!e) throw notFound('Experience'); const p = c.store.db.providers.find((x) => x.id === e.providerId);
    const ok = c.body?.approved !== false; if (ok && !p?.approved) throw new HttpError(409, 'Approve the provider before publishing their experience.');
    if (ok && !p?.consent.profile) throw new HttpError(409, 'Record the provider’s consent before publishing.'); e.approved = ok; audit(c, ok ? 'Experience published' : 'Experience unpublished', 'experience', e.id, e.name); return e;
  }),
  route('GET', '/culture/admin/providers', pub, (c) => c.store.db.providers),
  route('POST', '/culture/admin/providers', adm, (c) => { const d = parse(providerInput, c.body); const p: Provider = { id: c.store.next('PRV', 3), ...(d as any), approved: false }; c.store.db.providers.unshift(p); audit(c, 'Provider profile created', 'provider', p.id, p.name); return created(p); }),
  route('PUT', '/culture/admin/providers/:id', adm, (c) => { const p = c.store.db.providers.find((x) => x.id === c.params.id); if (!p) throw notFound('Provider'); const d = parse(providerInput, c.body); Object.assign(p, d); if (!p.consent.profile) c.store.db.experiences.filter((e) => e.providerId === p.id).forEach((e) => (e.approved = false)); audit(c, 'Provider profile updated', 'provider', p.id, 'consent: ' + JSON.stringify(p.consent)); return p; }),
  route('POST', '/culture/admin/providers/:id/approve', adm, (c) => { const p = c.store.db.providers.find((x) => x.id === c.params.id); if (!p) throw notFound('Provider'); const ok = c.body?.approved !== false; if (ok && !p.consent.profile) throw new HttpError(409, 'The provider has not consented to a public profile.'); p.approved = ok; audit(c, ok ? 'Provider approved' : 'Provider approval withdrawn', 'provider', p.id, p.name); return p; }),
  route('POST', '/culture/admin/providers/:id/invite', pub, (c) => { const p = c.store.db.providers.find((x) => x.id === c.params.id); if (!p) throw notFound('Provider'); const d = parse(inviteInput, c.body); p.invited = true; audit(c, 'Provider invited to add more sessions', 'provider', p.id, d.message); return p; }),
  route('GET', '/culture/admin/bookings', pub, (c) => {
    const { status, experienceId } = c.query; return c.store.db.bookings.filter((b) => (!status || b.status === status) && (!experienceId || b.experienceId === experienceId)).slice(0, 200).map((b) => { const e = c.store.db.experiences.find((x) => x.id === b.experienceId); const p = c.store.db.providers.find((x) => x.id === e?.providerId); return { ...b, experienceName: e?.name, providerName: p?.name, price: e?.price }; });
  }),
  route('POST', '/culture/admin/bookings/:id/status', pub, (c) => { const b = c.store.db.bookings.find((x) => x.id === c.params.id); if (!b) throw notFound('Booking'); const d = parse(bookingStatusInput, c.body); return setBooking(c, b, d.status, d.remarks); }),
  // Decision support only: shows distribution, never decides eligibility.
  route('GET', '/culture/participation', pub, (c) => {
    const { db } = c.store; const since = addDays(c.deps.now(), -90); const provs = db.providers.filter((p) => p.approved);
    const rows = provs.map((p) => { const es = db.experiences.filter((e) => e.providerId === p.id); const bs = db.bookings.filter((b) => es.some((e) => e.id === b.experienceId) && new Date(b.createdAt) >= since && !['cancelled'].includes(b.status)); return { providerId: p.id, name: p.name, craft: p.craft, experiences: es.filter((e) => e.approved).length, requests: bs.length, accepted: bs.filter((b) => ['accepted', 'completed'].includes(b.status)).length, completed: bs.filter((b) => b.status === 'completed').length, invited: !!p.invited }; });
    const total = rows.reduce((a, r) => a + r.requests, 0) || 1; const equal = 1 / Math.max(rows.length, 1);
    const withShare = rows.map((r) => ({ ...r, share: Math.round((r.requests / total) * 100), underrepresented: r.requests / total < equal * 0.5 })).sort((a, b) => b.requests - a.requests);
    return { rows: withShare, topShare: withShare[0]?.share ?? 0, note: 'Decision support only. Coordinators decide whom to invite; nothing here changes a provider’s eligibility automatically.' };
  }),
];
