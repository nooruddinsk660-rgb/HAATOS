import { useState } from 'react';
import { Download } from 'lucide-react';
import { useGet } from '@/hooks/useApi';
import { api, downloadCSV } from '@/services/api';
import { useRange } from '@/store/range';
import { Badge, Card, DataTable, ErrorBox, Loading, PageHeader, Pager, SearchBox, Select } from '@/components/ui';
import { fmtDateTime } from '@/utils/format';

export default function Audit() {
  const { from, to } = useRange(); const [q, setQ] = useState(''); const [entity, setEntity] = useState(''); const [role, setRole] = useState(''); const [page, setPage] = useState(1);
  const params = { q, entity, role, from, to }; const { data, error } = useGet<any>('/audit', { ...params, page });
  const reset = () => setPage(1);
  return <><PageHeader title="Audit logs" sub="An append-only record of who did what and when. Showing the selected date range." demo actions={<button className="btn-ghost" onClick={async () => downloadCSV(await api.get('/audit', { ...params, csv: 1 }))}><Download className="h-4 w-4" />Export CSV</button>} />
    <Card pad={false}><div className="flex flex-wrap gap-2 border-b border-line p-4"><SearchBox value={q} onChange={(v) => { setQ(v); reset(); }} placeholder="Search action, user or ID" /><Select value={entity} onChange={(v) => { setEntity(v); reset(); }} placeholder="All records" options={['vendor', 'stall', 'facility', 'report', 'fee', 'receipt', 'budget', 'expense', 'booking', 'provider', 'experience', 'user', 'settings', 'event', 'notice', 'grievance'].map((e) => ({ value: e, label: e }))} /><Select value={role} onChange={(v) => { setRole(v); reset(); }} placeholder="Any role" options={['admin', 'supervisor', 'vendor', 'public'].map((e) => ({ value: e, label: e }))} /></div>
      {error ? <div className="p-4"><ErrorBox error={error} /></div> : !data ? <Loading /> : <div className="p-2"><DataTable rows={data.items} cols={[{ key: 'at', header: 'When', render: (a: any) => fmtDateTime(a.at) }, { key: 'user', header: 'User', render: (a: any) => <>{a.userName}<span className="ml-2"><Badge>{a.role}</Badge></span></> }, { key: 'action', header: 'Action', render: (a: any) => <b>{a.action}</b> }, { key: 'entity', header: 'Record', render: (a: any) => <span className="font-mono text-xs">{a.entity} {a.entityId}</span> }, { key: 'detail', header: 'Detail', render: (a: any) => <span className="text-xs text-muted">{a.detail ?? ''}</span> }]} /><Pager page={data.page} pageSize={data.pageSize} total={data.total} onPage={setPage} /></div>}</Card></>;
}
