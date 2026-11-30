import type { Ctx } from '../core/router';
import type { FeeCategory, Receipt, Report } from '@shared/types';
import { LABELS } from '@shared/types';
import { addDays, inRange, monthKey, monthLabel } from '@shared/util';

export const OPEN: Report['status'][] = ['reported', 'assigned', 'in_progress', 'reopened'];
export function range(c: Ctx) {
  const now = c.deps.now();
  const from = c.query.from || new Date(now.getFullYear(), now.getMonth() - 5, 1).toISOString();
  const to = c.query.to || now.toISOString();
  return { from, to };
}
function months(from: string, to: string) {
  const out: string[] = []; const d = new Date(from); d.setDate(1); const end = new Date(to);
  while (d <= end && out.length < 36) { out.push(monthKey(d)); d.setMonth(d.getMonth() + 1); }
  return out;
}
export const sumAmt = (rs: Receipt[]) => rs.reduce((a, r) => a + r.amount, 0);

export function kpis(c: Ctx) {
  const { db } = c.store; const { from, to } = range(c);
  const reg = db.vendors.filter((v) => ['approved', 'submitted', 'under_review'].includes(v.applicationStatus));
  const occ = db.stalls.filter((s) => s.status === 'occupied').length;
  const rep = db.reports.filter((r) => inRange(r.createdAt, from, to));
  const resolved = rep.filter((r) => r.status === 'resolved').length; const open = rep.filter((r) => OPEN.includes(r.status)).length;
  const rec = db.receipts.filter((r) => r.recon !== 'reversed' && inRange(r.date, from, to));
  return {
    registeredVendors: reg.length, occupiedStalls: occ, totalStalls: db.stalls.length, occupancyPct: Math.round((occ / db.stalls.length) * 100),
    openReports: db.reports.filter((r) => OPEN.includes(r.status)).length, authorisedCollections: sumAmt(rec),
    pendingVerification: db.vendors.filter((v) => v.verification === 'pending' && ['submitted', 'under_review'].includes(v.applicationStatus)).length,
    resolutionRate: resolved + open ? Math.round((resolved / (resolved + open)) * 100) : 100,
  };
}

export function charts(c: Ctx) {
  const { db } = c.store; const { from, to } = range(c); const ms = months(from, to); const now = monthKey(c.deps.now());
  const liveOcc = Math.round((db.stalls.filter((s) => s.status === 'occupied').length / db.stalls.length) * 100);
  const occ = [...db.occupancy.filter((o) => o.month !== now), { month: now, occupancy: liveOcc }].filter((o) => ms.includes(o.month)).map((o) => ({ label: monthLabel(o.month), occupancy: o.occupancy }));
  const cat = new Map<string, number>(); db.vendors.filter((v) => v.applicationStatus === 'approved').forEach((v) => cat.set(v.category, (cat.get(v.category) ?? 0) + 1));
  const rcp = db.receipts.filter((r) => r.recon !== 'reversed');
  const collection = ms.map((m) => { const rs = rcp.filter((r) => monthKey(r.date) === m); return { label: monthLabel(m), recorded: sumAmt(rs), confirmed: sumAmt(rs.filter((r) => r.recon === 'matched')) }; });
  const rep = db.reports.filter((r) => inRange(r.createdAt, from, to));
  const status = (Object.keys(LABELS.report) as Report['status'][]).map((s) => ({ name: LABELS.report[s], key: s, value: rep.filter((r) => r.status === s).length })).filter((x) => x.value > 0);
  const trend = ms.map((m) => ({ label: monthLabel(m), reports: db.reports.filter((r) => monthKey(r.createdAt) === m).length, resolved: db.reports.filter((r) => r.status === 'resolved' && monthKey(r.updatedAt) === m).length }));
  const byCat = Object.entries(LABELS.reportCategory).map(([k, name]) => ({ name, value: rep.filter((r) => r.category === k).length })).filter((x) => x.value > 0).sort((a, b) => b.value - a.value);
  return { occupancyTrend: occ, vendorCategories: [...cat].map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value), collectionTrend: collection, maintenanceStatus: status, reportingTrend: trend, issuesByCategory: byCat };
}

export function reconSummary(c: Ctx) {
  const { from, to } = range(c);
  const rs = c.store.db.receipts.filter((r) => inRange(r.date, from, to));
  return (['matched', 'unmatched', 'needs_review', 'reversed'] as const).map((s) => ({ status: s, label: LABELS.recon[s], count: rs.filter((r) => r.recon === s).length, amount: sumAmt(rs.filter((r) => r.recon === s)) }));
}

export function revenueByCategory(c: Ctx) {
  const { from, to } = range(c);
  const rs = c.store.db.receipts.filter((r) => r.recon !== 'reversed' && inRange(r.date, from, to));
  return (Object.keys(LABELS.fee) as FeeCategory[]).map((k) => ({ category: k, name: LABELS.fee[k], recorded: sumAmt(rs.filter((r) => r.category === k)), confirmed: sumAmt(rs.filter((r) => r.category === k && r.recon === 'matched')), pending: sumAmt(rs.filter((r) => r.category === k && r.recon !== 'matched')) }));
}

// Revenue-to-maintenance ledger. Keeps the four mandatory figures distinct: collected, legally available for allocation, budget approved, actual expenditure.
export function ledger(c: Ctx) {
  const { db } = c.store; const elig = db.market.settings.allocationEligibleCategories;
  const confirmed = db.receipts.filter((r) => r.recon === 'matched');
  const collected = sumAmt(db.receipts.filter((r) => r.recon !== 'reversed'));
  const available = sumAmt(confirmed.filter((r) => elig.includes(r.category)));
  const approved = db.budgets.reduce((a, b) => a + b.approved, 0); const spent = db.expenses.reduce((a, e) => a + e.amount, 0);
  return { collected, eligibleAvailable: available, budgetApproved: approved, expenditure: spent, remainingAllocation: approved - spent, eligibleCategories: elig, budgets: db.budgets, expenses: db.expenses.slice().sort((a, b) => b.date.localeCompare(a.date)),
    note: 'Illustrative policy and budgeting view. Revenue is not automatically diverted; spending requires approved budgets and policies.' };
}

export function dashboard(c: Ctx) {
  const { db } = c.store; const rc = reconSummary(c);
  const pending = [
    { key: 'verify', label: 'Vendors awaiting verification', count: db.vendors.filter((v) => v.verification === 'pending' && ['submitted', 'under_review'].includes(v.applicationStatus)).length, link: '/admin/vendors?verification=pending' },
    { key: 'unassigned', label: 'Reports not yet assigned', count: db.reports.filter((r) => r.status === 'reported').length, link: '/admin/reports?status=reported' },
    { key: 'fees', label: 'Fee schedules awaiting approval', count: db.fees.filter((f) => f.approval === 'pending_approval').length, link: '/admin/fees' },
    { key: 'recon', label: 'Receipts needing review', count: db.receipts.filter((r) => r.recon === 'needs_review').length, link: '/admin/reconciliation?status=needs_review' },
    { key: 'bookings', label: 'Experience requests pending', count: db.bookings.filter((b) => b.status === 'pending').length, link: '/admin/bookings' },
    { key: 'renewals', label: 'Permits due for renewal', count: db.vendors.filter((v) => v.permitStatus === 'renewal_due').length, link: '/admin/vendors?permit=renewal_due' },
  ];
  const service = (Object.keys(LABELS.facility) as (keyof typeof LABELS.facility)[]).map((t) => { const fs = db.facilities.filter((f) => f.type === t); return { type: t, label: LABELS.facility[t], total: fs.length, operational: fs.filter((f) => f.status === 'operational').length }; });
  return {
    market: db.market, kpis: kpis(c), charts: charts(c), range: range(c), pending, service, reconciliation: rc,
    recentActivity: db.audit.slice(0, 8), recentReports: db.reports.slice(0, 5).map((r) => ({ ...r, facilityName: db.facilities.find((f) => f.id === r.facilityId)?.name })),
    upcomingEvents: db.events.filter((e) => new Date(e.date) >= addDays(c.deps.now(), -1)).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 4),
  };
}
