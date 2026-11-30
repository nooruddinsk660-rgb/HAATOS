import { route, HttpError, type RouteDef, type Ctx } from '../core/router';
import { LABELS, VENDOR_CATEGORIES } from '@shared/types';
import { toPublicVendor, notFound } from '../utils/helpers';
import { publicProvider } from './culture';
import { addDays } from '@shared/util';

const listed = (c: Ctx) => c.store.db.vendors.filter((v) => v.applicationStatus === 'approved' && v.listPublic);
export const publicRoutes: RouteDef[] = [
  route('GET', '/public/home', undefined, (c) => {
    const { db } = c.store; const now = c.deps.now();
    return { market: { name: db.market.name, city: db.market.city, state: db.market.state }, demoMode: db.market.settings.demoMode,
      counts: { vendors: listed(c).length, facilities: db.facilities.length, experiences: db.experiences.filter((e) => e.approved).length },
      categories: VENDOR_CATEGORIES.map((name) => ({ name, count: listed(c).filter((v) => v.category === name).length })).filter((x) => x.count),
      events: db.events.filter((e) => new Date(e.date) >= addDays(now, -1)).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 4), notices: db.notices.slice(0, 3),
      experiences: db.experiences.filter((e) => e.approved).slice(0, 4).map((e) => ({ id: e.id, name: e.name, category: e.category, durationMins: e.durationMins, price: e.price })),
      facilitySummary: (['toilet', 'water', 'parking', 'waste'] as const).map((t) => ({ type: t, label: LABELS.facility[t], total: db.facilities.filter((f) => f.type === t).length, operational: db.facilities.filter((f) => f.type === t && f.status === 'operational').length })) };
  }),
  route('GET', '/public/market', undefined, (c) => {
    const { db } = c.store; const pv = new Map(listed(c).map((v) => [v.id, v]));
    return { market: { name: db.market.name, blocks: db.market.blocks }, stalls: db.stalls.map((s) => ({ id: s.id, block: s.block, row: s.row, col: s.col, status: s.status, business: s.vendorId ? pv.get(s.vendorId)?.business : undefined, category: s.vendorId && pv.get(s.vendorId) ? s.category : undefined, vendorId: s.vendorId && pv.get(s.vendorId) ? s.vendorId : undefined })),
      facilities: db.facilities.map(({ id, type, name, x, y, status, accessible }) => ({ id, type, name, x, y, status, accessible, typeLabel: LABELS.facility[type] })) };
  }),
  route('GET', '/public/vendors', undefined, (c) => {
    const { q = '', category, block, availability, cultural } = c.query; const n = q.toLowerCase(); const { db } = c.store;
    return listed(c).filter((v) => { const s = v.stallId ? db.stalls.find((x) => x.id === v.stallId) : undefined; const avail = s?.status === 'occupied' ? 'open' : 'unavailable';
      return (!n || [v.business, v.category, ...v.products].some((x) => x.toLowerCase().includes(n))) && (!category || v.category === category) && (!block || v.block === block) && (!availability || avail === availability) && (!cultural || !!v.providerId); }).map((v) => toPublicVendor(v, c));
  }),
  route('GET', '/public/vendors/:id', undefined, (c) => { const v = listed(c).find((x) => x.id === c.params.id); if (!v) throw notFound('Vendor'); const p = v.providerId ? c.store.db.providers.find((x) => x.id === v.providerId && x.approved) : undefined; return { ...toPublicVendor(v, c), provider: p ? publicProvider(p) : undefined, experiences: p ? c.store.db.experiences.filter((e) => e.providerId === p.id && e.approved).map((e) => ({ id: e.id, name: e.name })) : [] }; }),
  route('GET', '/public/stalls/:id', undefined, (c) => { const s = c.store.db.stalls.find((x) => x.id === c.params.id); if (!s) throw notFound('Stall'); const v = s.vendorId ? listed(c).find((x) => x.id === s.vendorId) : undefined; return { id: s.id, block: s.block, status: s.status, statusLabel: LABELS.stall[s.status], vendor: v ? toPublicVendor(v, c) : undefined }; }),
  route('GET', '/public/search', undefined, (c) => {
    const n = (c.query.q ?? '').trim().toLowerCase(); if (n.length < 2) throw new HttpError(422, 'Type at least two characters to search.', { q: 'Too short' }); const { db } = c.store;
    return { vendors: listed(c).filter((v) => [v.business, v.category, ...v.products].some((x) => x.toLowerCase().includes(n))).slice(0, 12).map((v) => toPublicVendor(v, c)),
      facilities: db.facilities.filter((f) => (f.name + LABELS.facility[f.type]).toLowerCase().includes(n)).slice(0, 8).map(({ id, name, type }) => ({ id, name, typeLabel: LABELS.facility[type] })),
      experiences: db.experiences.filter((e) => e.approved && (e.name + e.category + e.description).toLowerCase().includes(n)).slice(0, 8).map(({ id, name, category }) => ({ id, name, category })) };
  }),
  route('GET', '/public/notices', undefined, (c) => c.store.db.notices),
  route('GET', '/public/events', undefined, (c) => c.store.db.events),
];
