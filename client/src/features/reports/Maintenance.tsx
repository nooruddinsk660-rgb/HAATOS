import { Link } from 'react-router-dom';
import { LABELS, type ReportStatus } from '@shared/types';
import { useGet } from '@/hooks/useApi';
import { Card, DemoTag, ErrorBox, Loading, PageHeader, Status, Empty } from '@/components/ui';

const COLS: { key: ReportStatus; hint: string }[] = [{ key: 'reported', hint: 'Needs triage' }, { key: 'assigned', hint: 'Owner set' }, { key: 'in_progress', hint: 'Work under way' }, { key: 'reopened', hint: 'Needs another look' }];
export default function Maintenance() {
  const { data, error } = useGet<any>('/reports', { open: 1, pageSize: 100, sort: 'createdAt', dir: 'asc' }); const { data: st } = useGet<any>('/reports-stats');
  if (!data) return error ? <ErrorBox error={error} /> : <Loading />;
  const items: any[] = data.items;
  return <><PageHeader title="Maintenance" sub="Open work by stage, and who is carrying it." demo />
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">{COLS.map((c) => { const rows = items.filter((r) => r.status === c.key); return <section key={c.key} aria-label={LABELS.report[c.key]} className="rounded-xl bg-[#EFE8D6]/70 p-3"><header className="mb-2 flex items-center justify-between px-1"><div><h3 className="!text-[0.95rem]">{LABELS.report[c.key]}</h3><p className="text-xs text-muted">{c.hint}</p></div><span className="rounded-full bg-white px-2 py-0.5 text-xs font-bold">{rows.length}</span></header>
      <div className="space-y-2">{rows.length === 0 && <p className="rounded-lg border border-dashed border-line p-4 text-center text-xs text-muted">Nothing here</p>}{rows.map((r) => <Link key={r.id} to={`/admin/reports/${r.id}`} className="card block p-3 text-sm hover:border-forest/50"><div className="flex items-start justify-between gap-2"><b>{LABELS.reportCategory[r.category as keyof typeof LABELS.reportCategory]}</b><Status kind="priority" value={r.priority} /></div><p className="mt-0.5 text-xs text-muted">{r.facilityName}</p><p className="mt-2 text-xs">{r.assignedTo ?? <span className="text-terracotta-ink">Unassigned</span>} · {r.ageDays} d</p></Link>)}</div></section>; })}</div>
    <Card title="Workload by assignee" className="mt-5">{st?.assignees.length ? <ul className="divide-y divide-line text-sm">{st.assignees.map((a: any) => <li key={a.name} className="flex items-center justify-between py-2.5"><span>{a.name}</span><b>{a.count} open</b></li>)}</ul> : <Empty title="No assigned work" />}</Card><p className="mt-3 text-xs text-muted"><DemoTag /> Open-work counts exclude resolved and rejected reports.</p></>;
}
