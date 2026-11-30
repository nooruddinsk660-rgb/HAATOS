import { useState } from 'react';
import { useGet, useAct } from '@/hooks/useApi';
import { Card, DataTable, ErrorBox, FormModal, Loading, PageHeader, Status } from '@/components/ui';
import { fmtDate } from '@/utils/format';

export default function Grievances() {
  const { data, error } = useGet<any[]>('/grievances'); const { run } = useAct(); const [g, setG] = useState<any>(null);
  return <><PageHeader title="Vendor grievances" sub="Support requests raised by vendors from their portal." demo />
    <Card pad={false}>{error ? <div className="p-4"><ErrorBox error={error} /></div> : !data ? <Loading /> : <div className="p-2"><DataTable rows={data} onRow={setG} empty={<p className="py-12 text-center text-sm text-muted">No grievances yet.</p>} cols={[{ key: 'id', header: 'Reference', render: (r: any) => <span className="font-mono text-xs">{r.id}</span> }, { key: 'vendorName', header: 'Vendor' }, { key: 'subject', header: 'Subject' }, { key: 'status', header: 'Status', render: (r: any) => <Status kind="grievance" value={r.status} /> }, { key: 'createdAt', header: 'Raised', render: (r: any) => fmtDate(r.createdAt) }]} /></div>}</Card>
    <FormModal open={!!g} onClose={() => setG(null)} title={g?.subject ?? ''} intro={g?.body} initial={{ status: g?.status ?? 'in_review', response: g?.response ?? '' }} fields={[{ name: 'status', label: 'Status', type: 'select', options: [{ value: 'open', label: 'Open' }, { value: 'in_review', label: 'In review' }, { value: 'closed', label: 'Closed' }] }, { name: 'response', label: 'Response to vendor', type: 'textarea', hint: 'Required to close' }]} onSubmit={(b) => run('post', `/grievances/${g.id}/respond`, b, 'Grievance updated')} /></>;
}
