import { route, parse, HttpError, created, type RouteDef, type Ctx } from '../core/router';
import { vendorInput, vendorDraftInput, vendorUpdate, reviewInput, deactivateInput } from '@shared/schemas';
import type { Vendor } from '@shared/types';
import { LABELS } from '@shared/types';
import { audit, notFound, page } from '../utils/helpers';
import { activity } from '../core/store';
import { hashStr, maskContact, addDays } from '@shared/util';

const find = (c: Ctx) => c.store.db.vendors.find((v) => v.id === c.params.id) ?? (() => { throw notFound('Vendor'); })();
const me = (c: Ctx) => c.user!.name;

function detail(c: Ctx, v: Vendor) {
  const { db } = c.store;
  const stall = v.stallId ? db.stalls.find((s) => s.id === v.stallId) : undefined;
  const fee = db.fees.find((f) => f.category === 'stall_fee' && f.approval === 'approved' && (stall ? f.applies.includes(stall.block) || (f.applies.includes('A–D') && 'ABCD'.includes(stall.block)) || (f.applies.includes('E–F') && 'EF'.includes(stall.block)) : true));
  return { ...v, stall, feeSchedule: fee ? { id: fee.id, name: fee.name, amount: fee.amount, unit: fee.unit, authRef: fee.authRef } : undefined,
    receipts: db.receipts.filter((r) => r.vendorId === v.id).slice(0, 12), provider: v.providerId ? db.providers.find((p) => p.id === v.providerId) : undefined };
}

export const vendorRoutes: RouteDef[] = [
  route('GET', '/vendors', ['admin', 'supervisor'], (c) => {
    const { q = '', category, verification, permit, block, application, sort = 'updatedAt', dir = 'desc' } = c.query;
    const needle = q.toLowerCase();
    let rows = c.store.db.vendors.filter((v) =>
      (!needle || [v.name, v.id, v.business, v.stallId ?? ''].some((x) => x.toLowerCase().includes(needle))) && (!category || v.category === category) && (!verification || v.verification === verification) &&
      (!permit || v.permitStatus === permit) && (!block || v.block === block) && (!application || v.applicationStatus === application) &&
      (c.query.unallocated !== '1' || !v.stallId || c.store.db.stalls.find((s) => s.id === v.stallId)?.status === 'reserved'));
    rows = rows.sort((a: any, b: any) => (String(a[sort] ?? '') > String(b[sort] ?? '') ? 1 : -1) * (dir === 'asc' ? 1 : -1));
    return page(rows.map(({ contactHash, docs, history, ...v }) => v), c);
  }),
  route('GET', '/vendors/:id', ['admin', 'supervisor'], (c) => detail(c, find(c))),
  route('POST', '/vendors', ['admin', 'supervisor'], (c) => {
    const draft = c.body?.saveDraft === true;
    const d: any = draft ? parse(vendorDraftInput, c.body) : parse(vendorInput, c.body);
    const contactHash = d.contact ? hashStr(d.contact) : '';
    const dup = c.store.db.vendors.find((v) => !['rejected', 'deactivated'].includes(v.applicationStatus) && ((contactHash && v.contactHash === contactHash) || (d.business && v.name.toLowerCase() === d.name.toLowerCase() && v.business.toLowerCase() === String(d.business).toLowerCase())));
    if (dup) throw new HttpError(409, `Possible duplicate of ${dup.id} (${dup.name}). Open that record instead of creating a new one.`, { contact: 'Matches an existing vendor' });
    const now = c.deps.now().toISOString(); const id = c.store.next('V');
    const v: Vendor = {
      id, name: d.name, business: d.business ?? '', category: d.category ?? 'Vegetables', applicationStatus: draft ? 'draft' : 'submitted', verification: 'pending', permitStatus: draft ? 'none' : 'pending',
      permitRef: draft ? undefined : `PRM-DEMO-${id.slice(2)}`, contactMasked: d.contact ? maskContact(d.contact) : '••••••', contactHash, preferredZone: d.preferredZone ?? 'any', products: d.products ?? [], description: d.description ?? '', schedule: d.schedule ?? 'Daily, 7:00 am – 8:00 pm',
      listPublic: d.listPublic ?? true, contactPublic: false, docs: (d.docs ?? []).map((x: any) => ({ ...x, addedAt: now })), history: [activity(me(c), draft ? 'Draft saved' : 'Application submitted', undefined, c.deps.now())], createdAt: now, updatedAt: now, synthetic: true,
    };
    c.store.db.vendors.unshift(v); audit(c, draft ? 'Vendor draft saved' : 'Vendor application submitted', 'vendor', id, v.name);
    return created(detail(c, v));
  }),
  route('PUT', '/vendors/:id', ['admin', 'supervisor'], (c) => {
    const v = find(c); if (v.applicationStatus === 'deactivated') throw new HttpError(409, 'Deactivated vendors cannot be edited.');
    const d = parse(vendorUpdate, c.body); Object.assign(v, d); v.updatedAt = c.deps.now().toISOString(); v.history.push(activity(me(c), 'Profile updated', Object.keys(d).join(', '), c.deps.now()));
    audit(c, 'Vendor updated', 'vendor', v.id, Object.keys(d).join(', ')); return detail(c, v);
  }),
  route('POST', '/vendors/:id/submit', ['admin', 'supervisor'], (c) => {
    const v = find(c); if (!['draft', 'rejected'].includes(v.applicationStatus)) throw new HttpError(409, 'Only draft or rejected applications can be submitted.');
    if (!v.business || !v.products.length || !v.contactHash) throw new HttpError(422, 'Complete business details, products and contact before submitting.', { business: 'Required before submission' });
    v.applicationStatus = 'submitted'; v.verification = 'pending'; v.permitStatus = 'pending'; v.permitRef ??= `PRM-DEMO-${v.id.slice(2)}`; v.updatedAt = c.deps.now().toISOString();
    v.history.push(activity(me(c), 'Submitted for verification', undefined, c.deps.now())); audit(c, 'Vendor submitted for verification', 'vendor', v.id); return detail(c, v);
  }),
  route('POST', '/vendors/:id/review', ['admin', 'supervisor'], (c) => {
    const v = find(c); const { decision, remarks } = parse(reviewInput, c.body); const admin = c.user!.role === 'admin'; const t = c.deps.now();
    if (decision === 'start_review') { if (v.applicationStatus !== 'submitted') throw new HttpError(409, 'Only submitted applications can enter review.'); v.applicationStatus = 'under_review'; }
    else if (decision === 'verify') { if (!['submitted', 'under_review'].includes(v.applicationStatus)) throw new HttpError(409, 'Verification applies to applications under review.'); v.verification = 'verified'; if (v.applicationStatus === 'submitted') v.applicationStatus = 'under_review'; }
    else if (decision === 'reject_verification') { if (!remarks) throw new HttpError(422, 'Remarks are required.', { remarks: 'Explain what could not be verified' }); v.verification = 'rejected'; }
    else {
      if (!admin) throw new HttpError(403, 'Only an administrator can approve or reject an application.');
      if (!['submitted', 'under_review'].includes(v.applicationStatus)) throw new HttpError(409, 'This application is not awaiting a decision.');
      if (decision === 'approve') { if (v.verification !== 'verified') throw new HttpError(409, 'Verify the vendor before approval.'); v.applicationStatus = 'approved'; v.permitStatus = 'active'; v.permitExpiry = addDays(t, 365).toISOString(); }
      else { if (!remarks) throw new HttpError(422, 'Remarks are required.', { remarks: 'Give a reason for rejection' }); v.applicationStatus = 'rejected'; v.verification = 'rejected'; v.permitStatus = 'none'; }
    }
    v.updatedAt = t.toISOString(); v.history.push(activity(me(c), `Review: ${decision.replace('_', ' ')}`, remarks, t)); audit(c, `Vendor review: ${decision}`, 'vendor', v.id, remarks); return detail(c, v);
  }),
  route('POST', '/vendors/:id/deactivate', ['admin'], (c) => {
    const v = find(c); const { reason } = parse(deactivateInput, c.body); if (v.applicationStatus === 'deactivated') throw new HttpError(409, 'Already deactivated.');
    if (v.stallId) { const s = c.store.db.stalls.find((x) => x.id === v.stallId); if (s) { s.status = 'available'; s.vendorId = undefined; s.category = undefined; } v.stallId = undefined; v.block = undefined; }
    v.applicationStatus = 'deactivated'; v.deactivationReason = reason; v.permitStatus = 'none'; v.updatedAt = c.deps.now().toISOString();
    v.history.push(activity(me(c), 'Deactivated', reason, c.deps.now())); audit(c, 'Vendor deactivated', 'vendor', v.id, reason); return detail(c, v);
  }),
  route('GET', '/vendors-meta/options', ['admin', 'supervisor'], (c) => ({ blocks: c.store.db.market.blocks, labels: LABELS.application })),
];
