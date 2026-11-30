import { Link } from 'react-router-dom';
import { useGet } from '@/hooks/useApi';
import { useRange } from '@/store/range';
import { Card, DataTable, DemoTag, ErrorBox, Kpi, Loading, PageHeader, Status } from '@/components/ui';
import { MultiBars } from '@/components/charts';
import { inr } from '@/utils/format';

export const SimBanner = () => <p className="mb-5 rounded-lg border border-mustard/50 bg-mustard/15 p-3 text-sm">Demonstration mode. Receipts are <b>simulated</b>: no payment gateway or government account is connected, and no money has moved. HAATOS supports records and reconciliation; fees and permissions remain under official authority.</p>;
export default function Revenue() {
  const { from, to } = useRange(); const { data: d, error } = useGet<any>('/revenue/overview', { from, to });
  if (!d) return error ? <ErrorBox error={error} /> : <Loading />;
  return <><PageHeader title="Revenue overview" sub="Authorised records for the selected period, with the stage each amount has reached." demo /><SimBanner />
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4"><Kpi label="Recorded" value={inr(d.totals.recorded)} sub="All non-reversed records" /><Kpi label="Confirmed receipts" value={inr(d.totals.confirmed)} sub="Matched in reconciliation" /><Kpi label="Pending reconciliation" value={inr(d.totals.pending)} sub="Unmatched or needs review" to="/admin/reconciliation" tone={d.totals.pending > 0 ? 'warn' : undefined} /><Kpi label="Cancelled or reversed" value={inr(d.reversed)} sub="Excluded from totals" to="/admin/reconciliation?status=reversed" /></div>
    <div className="mt-5 grid gap-5 lg:grid-cols-3"><Card title="By fee category" className="lg:col-span-2" pad={false}><div className="p-2"><DataTable rows={d.categories} cols={[{ key: 'name', header: 'Category' }, { key: 'expected', header: 'Expected*', render: (r: any) => r.expected === null ? <span className="text-muted">n/a</span> : inr(r.expected) }, { key: 'recorded', header: 'Recorded', render: (r: any) => inr(r.recorded) }, { key: 'confirmed', header: 'Confirmed', render: (r: any) => inr(r.confirmed) }, { key: 'pending', header: 'Pending', render: (r: any) => <span className={r.pending ? 'font-semibold text-terracotta-ink' : ''}>{inr(r.pending)}</span> }]} /></div><p className="px-5 pb-4 text-xs text-muted">* {d.expectedNote}</p></Card>
      <Card title="Reconciliation status"><ul className="divide-y divide-line">{d.reconciliation.map((r: any) => <li key={r.status}><Link to={`/admin/reconciliation?status=${r.status}`} className="flex items-center justify-between py-2.5 text-sm hover:text-terracotta-ink"><Status kind="recon" value={r.status} /><span><b>{r.count}</b> <span className="text-muted">· {inr(r.amount)}</span></span></Link></li>)}</ul></Card>
      <Card title="Monthly recorded vs confirmed" className="lg:col-span-3"><MultiBars data={d.trend} keys={[{ key: 'recorded', name: 'Recorded' }, { key: 'confirmed', name: 'Confirmed', color: '#B96745' }]} money /></Card></div>
    <p className="mt-3 text-xs text-muted"><DemoTag /> Amounts are illustrative and not real collections.</p></>;
}
