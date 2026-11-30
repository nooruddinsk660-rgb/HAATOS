import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { LABELS } from '@shared/types';
import { useGet } from '@/hooks/useApi';
import { Card, DataTable, DemoTag, ErrorBox, Kpi, Loading, PageHeader, Pager, SearchBox, Select, Status } from '@/components/ui';
import { fmtDate } from '@/utils/format';

export default function ReportList() {
  const [sp, setSp] = useSearchParams(); const nav = useNavigate(); const g = (k: string) => sp.get(k) ?? '';
  const set = (k: string, v: string) => { const n = new URLSearchParams(sp); v ? n.set(k, v) : n.delete(k); if (k !== 'page') n.delete('page'); setSp(n, { replace: true }); };
  const q = { q: g('q'), status: g('status'), priority: g('priority'), category: g('category'), open: g('open'), sort: g('sort') || 'createdAt', dir: g('dir') || 'desc', page: g('page') || '1' };
  const { data, error } = useGet<any>('/reports', q); const { data: st } = useGet<any>('/reports-stats');
  const onSort = (k: string) => { const n = new URLSearchParams(sp); n.set('sort', k); n.set('dir', q.sort === k && q.dir === 'asc' ? 'desc' : 'asc'); setSp(n, { replace: true }); };
  return <>
    <PageHeader title="Reported issues" sub="Complaints from QR reports and staff, with assignment and full status history." demo />
    {st && <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-6"><Kpi label="Open complaints" value={st.open} to="/admin/reports?open=1" /><Kpi label="Resolution rate" value={`${st.resolutionRate}%`} /><Kpi label="Avg. time to resolve" value={`${st.avgResolutionHours} h`} /><Kpi label="Oldest open" value={`${st.oldestOpenDays} d`} tone={st.oldestOpenDays > 5 ? 'warn' : undefined} />
      <div className="card col-span-2 p-4"><p className="text-xs font-semibold uppercase tracking-wide text-muted">Open by priority</p><div className="mt-2 flex gap-4">{st.priority.map((p: any) => <Link key={p.priority} to={`/admin/reports?open=1&priority=${p.priority}`} className="flex items-center gap-2"><Status kind="priority" value={p.priority} /><b>{p.count}</b></Link>)}</div></div></div>}
    <Card pad={false}><div className="flex flex-wrap items-center gap-2 border-b border-line p-4"><SearchBox value={q.q} onChange={(v) => set('q', v)} placeholder="Search reference or description" />
      <Select value={q.status} onChange={(v) => set('status', v)} placeholder="Any status" options={Object.entries(LABELS.report).map(([value, label]) => ({ value, label }))} /><Select value={q.priority} onChange={(v) => set('priority', v)} placeholder="Any priority" options={[{ value: 'high', label: 'High' }, { value: 'medium', label: 'Medium' }, { value: 'low', label: 'Low' }]} />
      <Select value={q.category} onChange={(v) => set('category', v)} placeholder="Any issue" options={Object.entries(LABELS.reportCategory).map(([value, label]) => ({ value, label }))} />
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-4 w-4 accent-[#24483B]" checked={q.open === '1'} onChange={(e) => set('open', e.target.checked ? '1' : '')} />Open only</label></div>
      {error ? <div className="p-4"><ErrorBox error={error} /></div> : !data ? <Loading /> : <div className="p-2"><DataTable rows={data.items} sort={q.sort} dir={q.dir as any} onSort={onSort} onRow={(r: any) => nav(`/admin/reports/${r.id}`)}
        cols={[{ key: 'tracking', header: 'Reference', render: (r: any) => <span className="font-mono text-xs">{r.tracking}</span> }, { key: 'facilityName', header: 'Facility', render: (r: any) => r.facilityName }, { key: 'category', header: 'Issue', sort: 'category', render: (r: any) => LABELS.reportCategory[r.category as keyof typeof LABELS.reportCategory] },
          { key: 'priority', header: 'Priority', sort: 'priority', render: (r: any) => <Status kind="priority" value={r.priority} /> }, { key: 'status', header: 'Status', sort: 'status', render: (r: any) => <Status kind="report" value={r.status} /> }, { key: 'assignedTo', header: 'Assigned to', render: (r: any) => r.assignedTo ?? <span className="text-muted">Unassigned</span> },
          { key: 'age', header: 'Pending', sort: 'createdAt', render: (r: any) => ['resolved', 'rejected'].includes(r.status) ? '—' : `${r.ageDays} d` }, { key: 'createdAt', header: 'Reported', render: (r: any) => fmtDate(r.createdAt) }]} />
        <Pager page={data.page} pageSize={data.pageSize} total={data.total} onPage={(p) => set('page', String(p))} /></div>}</Card><p className="mt-3 text-xs text-muted"><DemoTag /> Reports are synthetic.</p></>;
}
