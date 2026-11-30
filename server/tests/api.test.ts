import { describe, it, expect, beforeEach } from 'vitest';
import { Store } from '../src/core/store';
import { dispatch, type Deps } from '../src/core/router';
import { authenticateLocal } from '../src/core/auth';
import { routes } from '../src/routes';
import { createSeed } from '../src/seed';

const deps: Deps = { signToken: (u) => `local.${u.id}`, verifyPassword: (_u, p) => p === 'pw', now: () => NOW };
let NOW = new Date('2026-11-28T10:00:00Z'); let store: Store;
const call = (method: string, path: string, o: { body?: unknown; token?: string; query?: Record<string, string> } = {}) => dispatch(routes, { method, path, body: o.body, query: o.query, token: o.token }, store, deps, authenticateLocal);
const ADMIN = 'local.U-ADMIN', SUP = 'local.U-SUP1', VEN = 'local.U-V1';
beforeEach(() => { NOW = new Date('2026-11-28T10:00:00Z'); store = new Store(createSeed(NOW)); });

describe('seed and KPIs', () => {
  it('matches the illustrative demo figures and is labelled synthetic', async () => {
    const r = await call('GET', '/dashboard', { token: ADMIN });
    expect(r.status).toBe(200);
    expect(r.body.kpis.registeredVendors).toBe(128); expect(r.body.kpis.occupancyPct).toBe(87); expect(r.body.kpis.openReports).toBe(6);
    expect(store.db.vendors.every((v) => v.synthetic)).toBe(true);
    expect(r.body.charts.occupancyTrend.length).toBeGreaterThan(3);
  });
});

describe('access control', () => {
  it('removes financial data from the supervisor dashboard on the server', async () => {
    const r = await call('GET', '/dashboard', { token: SUP }); expect(r.status).toBe(200); expect(r.body.kpis.authorisedCollections).toBeUndefined(); expect(r.body.charts.collectionTrend).toBeUndefined(); expect(r.body.reconciliation).toBeNull();
  });
  it('requires sign-in and respects roles', async () => {
    expect((await call('GET', '/vendors')).status).toBe(401);
    expect((await call('GET', '/vendors', { token: VEN })).status).toBe(403);
    expect((await call('GET', '/revenue/overview', { token: SUP })).status).toBe(403);
    expect((await call('GET', '/users', { token: SUP })).status).toBe(403);
    expect((await call('GET', '/reports-centre/fee-reconciliation', { token: SUP })).status).toBe(403);
    expect((await call('POST', '/fee-schedules', { token: SUP, body: {} })).status).toBe(403);
    expect((await call('GET', '/vendors', { token: ADMIN })).status).toBe(200);
  });
  it('lets only an administrator allocate stalls or approve vendors', async () => {
    const v = store.db.vendors.find((x) => x.applicationStatus === 'under_review')!; const s = store.db.stalls.find((x) => x.status === 'available')!;
    expect((await call('POST', `/stalls/${s.id}/assign`, { token: SUP, body: { vendorId: v.id } })).status).toBe(403);
    expect((await call('POST', `/vendors/${v.id}/review`, { token: SUP, body: { decision: 'approve' } })).status).toBe(403);
  });
  it('rejects a vendor trying to change their own stall or fees', async () => {
    expect((await call('POST', '/stalls/A-01/assign', { token: VEN, body: { vendorId: 'V-0001' } })).status).toBe(403);
    expect((await call('PUT', '/fee-schedules/FEE-0001', { token: VEN, body: {} })).status).toBe(403);
  });
});

describe('vendor lifecycle', () => {
  it('detects duplicates and validates inputs', async () => {
    const body = { name: 'Test Vendor', contact: '9123456780', business: 'Test Stall', category: 'Vegetables', products: 'Potato, Onion', preferredZone: 'A', docs: [] };
    const a = await call('POST', '/vendors', { token: ADMIN, body }); expect(a.status).toBe(201); expect(a.body.contactMasked).toBe('91••••••80'); expect(a.body.applicationStatus).toBe('submitted');
    expect(JSON.stringify(a.body)).not.toContain('9123456780');
    const dup = await call('POST', '/vendors', { token: ADMIN, body: { ...body, name: 'Someone Else', business: 'Other' } }); expect(dup.status).toBe(409);
    const bad = await call('POST', '/vendors', { token: ADMIN, body: { ...body, contact: '123' } }); expect(bad.status).toBe(422); expect(bad.body.fields.contact).toBeTruthy();
  });
  it('requires verification before approval, then allocation needs a free stall', async () => {
    const v = store.db.vendors.find((x) => x.applicationStatus === 'submitted')!;
    expect((await call('POST', `/vendors/${v.id}/review`, { token: ADMIN, body: { decision: 'approve' } })).status).toBe(409);
    expect((await call('POST', `/vendors/${v.id}/review`, { token: SUP, body: { decision: 'verify' } })).status).toBe(200);
    expect((await call('POST', `/vendors/${v.id}/review`, { token: ADMIN, body: { decision: 'approve' } })).body.applicationStatus).toBe('approved');
    const reserved = store.db.stalls.find((s) => s.vendorId === v.id && s.status === 'reserved')!; // reserved for this applicant pending authorisation
    const free = store.db.stalls.find((s) => s.status === 'available')!;
    expect((await call('POST', `/stalls/${free.id}/assign`, { token: ADMIN, body: { vendorId: v.id } })).status).toBe(409); // holds a reservation already
    expect((await call('POST', `/stalls/${reserved.id}/assign`, { token: ADMIN, body: { vendorId: v.id } })).body.status).toBe('occupied');
    const taken = store.db.stalls.find((s) => s.status === 'occupied')!;
    const r = await call('POST', `/stalls/${taken.id}/assign`, { token: ADMIN, body: { vendorId: v.id } }); expect(r.status).toBe(409);
    expect((await call('POST', `/stalls/${free.id}/assign`, { token: ADMIN, body: { vendorId: v.id } })).status).toBe(409); // already holds a stall
  });
  it('never lets two vendors share an exclusive stall', async () => {
    const taken = store.db.stalls.find((s) => s.status === 'occupied')!; const other = store.db.vendors.find((x) => x.applicationStatus === 'approved' && x.stallId !== taken.id)!;
    const r = await call('POST', `/stalls/${taken.id}/assign`, { token: ADMIN, body: { vendorId: other.id } }); expect(r.status).toBe(409);
    expect(store.db.stalls.find((s) => s.id === taken.id)!.vendorId).not.toBe(other.id);
  });
  it('releases the stall on deactivation and writes an audit entry', async () => {
    const v = store.db.vendors.find((x) => x.applicationStatus === 'approved')!; const sid = v.stallId!; const before = store.db.audit.length;
    expect((await call('POST', `/vendors/${v.id}/deactivate`, { token: ADMIN, body: { reason: 'x' } })).status).toBe(422);
    expect((await call('POST', `/vendors/${v.id}/deactivate`, { token: ADMIN, body: { reason: 'Permit surrendered' } })).status).toBe(200);
    expect(store.db.stalls.find((s) => s.id === sid)!.status).toBe('available'); expect(store.db.audit.length).toBeGreaterThan(before);
  });
});

describe('facility reports', () => {
  it('lets the public report without an account and track the status', async () => {
    const fac = store.db.facilities[0]!;
    const r = await call('POST', '/public/reports', { body: { facilityId: fac.id, category: 'unclean_toilet', description: 'Floor is wet and dirty near the entrance' } });
    expect(r.status).toBe(201); expect(r.body.tracking).toMatch(/^HT-\d{6}$/);
    const t = await call('GET', `/public/reports/${r.body.tracking}`); expect(t.status).toBe(200); expect(t.body.status).toBe('reported'); expect(JSON.stringify(t.body)).not.toContain('reporterContact');
    expect((await call('POST', '/public/reports', { body: { facilityId: fac.id, category: 'other', description: 'short' } })).status).toBe(422);
  });
  it('enforces the lifecycle, requires completion remarks and restricts reopening', async () => {
    const fac = store.db.facilities[0]!; const r = (await call('POST', '/public/reports', { body: { facilityId: fac.id, category: 'broken_lighting', description: 'Light is out near gate two' } })).body;
    const id = store.db.reports.find((x) => x.tracking === r.tracking)!.id;
    expect((await call('POST', `/reports/${id}/status`, { token: SUP, body: { status: 'resolved' } })).status).toBe(409); // cannot skip assignment
    expect((await call('POST', `/reports/${id}/assign`, { token: SUP, body: { assignedTo: 'Electrical team' } })).body.status).toBe('assigned');
    expect((await call('POST', `/reports/${id}/status`, { token: SUP, body: { status: 'in_progress' } })).body.status).toBe('in_progress');
    const noRemarks = await call('POST', `/reports/${id}/status`, { token: SUP, body: { status: 'resolved' } }); expect(noRemarks.status).toBe(422);
    const done = await call('POST', `/reports/${id}/status`, { token: SUP, body: { status: 'resolved', remarks: 'Replaced the lamp and tested' } }); expect(done.body.status).toBe('resolved');
    expect((await call('POST', `/reports/${id}/status`, { token: SUP, body: { status: 'reopened', remarks: 'Still not working' } })).status).toBe(403);
    const re = await call('POST', `/reports/${id}/status`, { token: ADMIN, body: { status: 'reopened', remarks: 'Still not working' } }); expect(re.body.status).toBe('reopened');
    const full = (await call('GET', `/reports/${id}`, { token: ADMIN })).body; expect(full.timeline.map((x: any) => x.to)).toEqual(['reported', 'assigned', 'in_progress', 'resolved', 'reopened']);
  });
});

describe('revenue and ledger', () => {
  it('keeps collected, available, approved and spent distinct and blocks overspending', async () => {
    const l = (await call('GET', '/revenue/ledger', { token: ADMIN })).body;
    expect(l.remainingAllocation).toBe(l.budgetApproved - l.expenditure); expect(l.eligibleAvailable).toBeLessThanOrEqual(l.collected);
    const over = await call('POST', '/revenue/expenses', { token: ADMIN, body: { budgetId: 'BUD-0001', date: '2026-11-01', description: 'Big job', amount: l.remainingAllocation + 1 } }); expect(over.status).toBe(409);
    const ok = await call('POST', '/revenue/expenses', { token: ADMIN, body: { budgetId: 'BUD-0001', date: '2026-11-01', description: 'Small job', amount: 1000 } }); expect(ok.status).toBe(201);
    expect((await call('GET', '/revenue/ledger', { token: ADMIN })).body.remainingAllocation).toBe(l.remainingAllocation - 1000);
  });
  it('requires re-approval when an approved fee is edited and audits the change', async () => {
    const f = store.db.fees.find((x) => x.approval === 'approved')!; const before = store.db.audit.length;
    const body = { name: f.name, category: f.category, applies: f.applies, amount: f.amount + 50, unit: f.unit, effective: f.effective, authRef: f.authRef, eligibleForAllocation: f.eligibleForAllocation };
    const r = await call('PUT', `/fee-schedules/${f.id}`, { token: ADMIN, body }); expect(r.body.approval).toBe('pending_approval'); expect(store.db.audit.length).toBe(before + 1);
    expect((await call('POST', '/fee-schedules', { token: ADMIN, body: { ...body, effective: '2026-12-01', expiry: '2026-11-01' } })).status).toBe(422);
  });
  it('reconciles receipts, requires a reason to reverse and exports CSV', async () => {
    const r = store.db.receipts.find((x) => x.recon === 'unmatched')!;
    expect((await call('POST', `/receipts/${r.id}/reconcile`, { token: ADMIN, body: { status: 'reversed' } })).status).toBe(422);
    expect((await call('POST', `/receipts/${r.id}/reconcile`, { token: ADMIN, body: { status: 'matched' } })).body.recon).toBe('matched');
    const csv = (await call('GET', '/receipts', { token: ADMIN, query: { csv: '1' } })).body; expect(csv.csv.split('\n')[0]).toContain('Reconciliation status'); expect(csv.csv).toContain('demonstration');
  });
});

describe('culture', () => {
  it('protects capacity, never auto-confirms, and honours artisan consent', async () => {
    const e = store.db.experiences.find((x) => x.approved && x.capacity <= 10)!; const date = e.availableDates[0]!;
    const b = await call('POST', '/culture/bookings', { body: { experienceId: e.id, visitorName: 'Test Visitor', visitorContact: '9876543210', date, party: 2 } }); expect(b.status).toBe(201); expect(b.body.status).toBe('pending');
    const big = await call('POST', '/culture/bookings', { body: { experienceId: e.id, visitorName: 'Test Visitor', visitorContact: '9876543210', date, party: e.capacity + 1 } }); expect(big.status).toBe(409);
    expect((await call('POST', `/culture/admin/bookings/${b.body.id}/status`, { token: ADMIN, body: { status: 'declined' } })).status).toBe(422);
    expect((await call('POST', `/culture/admin/bookings/${b.body.id}/status`, { token: ADMIN, body: { status: 'accepted' } })).body.status).toBe('accepted');
    const p = store.db.providers.find((x) => x.approved)!; p.consent.profile = false;
    expect((await call('GET', `/culture/providers/${p.id}`)).body.story).toBeNull();
    const unconsented = store.db.providers.find((x) => !x.approved)!; const ex = store.db.experiences.find((x) => x.providerId === unconsented.id)!;
    expect((await call('POST', `/culture/admin/experiences/${ex.id}/approve`, { token: ADMIN, body: {} })).status).toBe(409);
  });
  it('shows participation as decision support without changing eligibility', async () => {
    const r = (await call('GET', '/culture/participation', { token: ADMIN })).body; expect(r.rows.length).toBeGreaterThan(3); expect(r.rows.some((x: any) => x.underrepresented)).toBe(true); expect(r.note).toMatch(/Decision support/);
    const before = store.db.providers.map((p) => p.approved); await call('POST', `/culture/admin/providers/${r.rows[3].providerId}/invite`, { token: SUP, body: {} }); expect(store.db.providers.map((p) => p.approved)).toEqual(before);
  });
});

describe('privacy', () => {
  it('never exposes contact hashes, unlisted vendors or hidden contacts to the public', async () => {
    const list = (await call('GET', '/public/vendors')).body; expect(list.length).toBeGreaterThan(50);
    expect(JSON.stringify(list)).not.toMatch(/contactHash|9000|permitRef|passwordHash/); expect(list.every((v: any) => v.contact === undefined)).toBe(true);
    const hidden = store.db.vendors.find((v) => v.applicationStatus === 'approved' && !v.listPublic)!; expect((await call('GET', `/public/vendors/${hidden.id}`)).status).toBe(404);
    expect(JSON.stringify(store.db.market)).not.toMatch(/street|pin ?code|residen/i);
  });
  it('does not return password hashes from user endpoints', async () => { store.db.users[0]!.passwordHash = 'salt:hash'; expect(JSON.stringify((await call('GET', '/users', { token: ADMIN })).body)).not.toContain('passwordHash'); });
});

describe('admin safeguards', () => {
  it('protects the last administrator and logs role changes', async () => {
    expect((await call('POST', '/users/U-ADMIN/role', { token: ADMIN, body: { role: 'supervisor' } })).status).toBe(409);
    expect((await call('POST', '/users/U-SUP2/role', { token: ADMIN, body: { role: 'admin' } })).status).toBe(200);
    expect(store.db.audit[0]!.action).toBe('User access changed');
  });
  it('signs in with the right password only', async () => {
    expect((await call('POST', '/auth/login', { body: { email: 'admin@haatos.demo', password: 'nope' } })).status).toBe(401);
    expect((await call('POST', '/auth/login', { body: { email: 'admin@haatos.demo', password: 'pw' } })).body.token).toBe('local.U-ADMIN');
  });
});
