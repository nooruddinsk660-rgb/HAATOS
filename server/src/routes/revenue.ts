import { route, parse, HttpError, created, type RouteDef, type Ctx } from '../core/router';
import { feeInput, approvalInput, receiptInput, reconInput, budgetInput, expenseInput } from '@shared/schemas';
import { LABELS, type FeeCategory, type Receipt } from '@shared/types';
import { toCSV, inRange, fmtDate, monthKey } from '@shared/util';
import { audit, notFound, page } from '../utils/helpers';
import { range, revenueByCategory, reconSummary, ledger, sumAmt, charts } from '../services/analytics';

const A = ['admin'] as const; const admin = [...A] as ('admin')[];
const findFee = (c: Ctx) => c.store.db.fees.find((f) => f.id === c.params.id) ?? (() => { throw notFound('Fee schedule'); })();
function filterReceipts(c: Ctx) {
  const { from, to, category, status, q = '' } = c.query;
  return c.store.db.receipts.filter((r) => (!from && !to || inRange(r.date, from, to)) && (!category || r.category === category) && (!status || r.recon === status) && (!q || (r.id + r.payerRef + r.paymentRef).toLowerCase().includes(q.toLowerCase())));
}
function months(from: string, to: string) { const out: string[] = []; const d = new Date(from); d.setDate(1); const e = new Date(to); while (d <= e && out.length < 36) { out.push(monthKey(d)); d.setMonth(d.getMonth() + 1); } return out; }
export const receiptCsv = (rows: Receipt[]) => ({ filename: 'receipts-reconciliation.csv', csv: toCSV(['Receipt', 'Category', 'Payer reference', 'Amount (INR)', 'Payment reference', 'Date', 'Reconciliation status', 'Simulated'], rows.map((r) => [r.id, LABELS.fee[r.category], r.payerRef, r.amount, r.paymentRef, fmtDate(r.date), LABELS.recon[r.recon], 'Yes (demonstration)'])) });

export const revenueRoutes: RouteDef[] = [
  route('GET', '/revenue/overview', admin, (c) => {
    const { from, to } = range(c); const { db } = c.store; const rows = revenueByCategory(c);
    const ms = months(from, to).length; const occ = db.stalls.filter((s) => s.status === 'occupied');
    const stallExpected = occ.reduce((a, s) => { const f = db.fees.find((x) => x.category === 'stall_fee' && x.approval === 'approved' && ((x.applies.includes('A–D') && 'ABCD'.includes(s.block)) || (x.applies.includes('E–F') && 'EF'.includes(s.block)))); return a + (f?.amount ?? 0); }, 0) * ms;
    const reversed = sumAmt(db.receipts.filter((r) => r.recon === 'reversed' && inRange(r.date, from, to)));
    return { range: { from, to }, categories: rows.map((r) => ({ ...r, expected: r.category === 'stall_fee' ? stallExpected : null })), expectedNote: 'Expected stall fees are an estimate from current occupancy and approved schedules. Other categories have no fixed expectation.', reversed, reconciliation: reconSummary(c), trend: charts(c).collectionTrend,
      totals: { recorded: rows.reduce((a, r) => a + r.recorded, 0), confirmed: rows.reduce((a, r) => a + r.confirmed, 0), pending: rows.reduce((a, r) => a + r.pending, 0) } };
  }),
  route('GET', '/fee-schedules', admin, (c) => c.store.db.fees),
  route('POST', '/fee-schedules', admin, (c) => { const d = parse(feeInput, c.body); const f = { id: c.store.next('FEE'), ...d, expiry: d.expiry || undefined, approval: 'draft' as const }; c.store.db.fees.unshift(f); audit(c, 'Fee schedule drafted', 'fee', f.id, f.name); return created(f); }),
  route('PUT', '/fee-schedules/:id', admin, (c) => {
    const f = findFee(c); const d = parse(feeInput, c.body); const before = `${f.amount}`; const wasApproved = f.approval === 'approved';
    Object.assign(f, d, { expiry: d.expiry || undefined }); if (wasApproved) f.approval = 'pending_approval';
    audit(c, wasApproved ? 'Approved fee changed — re-approval required' : 'Fee schedule edited', 'fee', f.id, `amount ${before} → ${f.amount}`); return f;
  }),
  route('POST', '/fee-schedules/:id/approval', admin, (c) => {
    const f = findFee(c); const { decision, remarks } = parse(approvalInput, c.body);
    if (decision === 'submit') { if (!['draft', 'rejected'].includes(f.approval)) throw new HttpError(409, 'Only drafts can be submitted.'); f.approval = 'pending_approval'; }
    else if (decision === 'approve') { if (f.approval !== 'pending_approval') throw new HttpError(409, 'Only schedules pending approval can be approved.'); f.approval = 'approved'; }
    else { if (f.approval !== 'pending_approval') throw new HttpError(409, 'Only schedules pending approval can be rejected.'); if (!remarks) throw new HttpError(422, 'Remarks are required.', { remarks: 'Give a reason' }); f.approval = 'rejected'; }
    audit(c, `Fee schedule ${decision}`, 'fee', f.id, remarks); return f;
  }),
  route('GET', '/receipts', admin, (c) => { const rows = filterReceipts(c); if (c.query.csv === '1') return receiptCsv(rows); return { ...page(rows, c, 20), summary: { count: rows.length, amount: sumAmt(rows) } }; }),
  route('POST', '/receipts', admin, (c) => {
    const d = parse(receiptInput, c.body); if (c.store.db.market.settings.demoMode === false) throw new HttpError(409, 'Manual receipts are available in demonstration mode only.');
    const r: Receipt = { id: c.store.next('RCP-DEMO'), category: d.category as FeeCategory, payerRef: d.payerRef, vendorId: d.vendorId, amount: d.amount, paymentRef: `SIM-${100000 + Math.floor(Math.random() * 899999)}`, date: new Date(d.date).toISOString(), recon: 'unmatched', simulated: true, note: d.note };
    c.store.db.receipts.unshift(r); audit(c, 'Simulated receipt recorded', 'receipt', r.id, `${r.amount} · ${r.category}`); return created(r);
  }),
  route('POST', '/receipts/:id/reconcile', admin, (c) => {
    const r = c.store.db.receipts.find((x) => x.id === c.params.id); if (!r) throw notFound('Receipt'); const d = parse(reconInput, c.body);
    if (d.status === 'reversed' && !d.note) throw new HttpError(422, 'A reason is required to reverse a record.', { note: 'Give a reason' });
    if (r.recon === 'reversed' && d.status !== 'needs_review') throw new HttpError(409, 'A reversed record can only be sent back for review.');
    const prev = r.recon; r.recon = d.status; if (d.note) r.note = d.note; audit(c, `Receipt ${prev} → ${d.status}`, 'receipt', r.id, d.note); return r;
  }),
  route('GET', '/revenue/ledger', admin, (c) => ledger(c)),
  route('POST', '/revenue/budgets', admin, (c) => { const d = parse(budgetInput, c.body); const b = { id: c.store.next('BUD'), ...d }; c.store.db.budgets.push(b); audit(c, 'Budget allocation recorded', 'budget', b.id, `${b.label} ${b.approved}`); return created(b); }),
  route('POST', '/revenue/expenses', admin, (c) => {
    const d = parse(expenseInput, c.body); const b = c.store.db.budgets.find((x) => x.id === d.budgetId); if (!b) throw notFound('Budget');
    const spent = c.store.db.expenses.filter((e) => e.budgetId === b.id).reduce((a, e) => a + e.amount, 0);
    if (spent + d.amount > b.approved) throw new HttpError(409, `This would exceed the approved allocation (balance ₹${(b.approved - spent).toLocaleString('en-IN')}).`, { amount: 'Exceeds remaining balance' });
    const e = { id: c.store.next('EXP'), ...d, date: new Date(d.date).toISOString() }; c.store.db.expenses.push(e); audit(c, 'Maintenance expenditure recorded', 'expense', e.id, `${e.description} ${e.amount}`); return created(e);
  }),
];
