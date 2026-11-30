import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Plus, Pencil, Eye } from 'lucide-react';
import { useState } from 'react';
import { VENDOR_CATEGORIES, LABELS } from '@shared/types';
import { useGet, useAct } from '@/hooks/useApi';
import { Card, DataTable, DemoTag, ErrorBox, FormModal, Loading, PageHeader, Pager, SearchBox, Select, Status } from '@/components/ui';
import { fmtDate } from '@/utils/format';

export default function VendorList() {
  const [sp, setSp] = useSearchParams(); const nav = useNavigate(); const { run } = useAct(); const [edit, setEdit] = useState<any>(null);
  const g = (k: string) => sp.get(k) ?? ''; const set = (k: string, v: string) => { const n = new URLSearchParams(sp); v ? n.set(k, v) : n.delete(k); if (k !== 'page') n.delete('page'); setSp(n, { replace: true }); };
  const q = { q: g('q'), category: g('category'), verification: g('verification'), permit: g('permit'), block: g('block'), application: g('application'), sort: g('sort') || 'updatedAt', dir: g('dir') || 'desc', page: g('page') || '1' };
  const { data, error } = useGet<any>('/vendors', q); const { data: meta } = useGet<any>('/vendors-meta/options');
  const onSort = (k: string) => { const n = new URLSearchParams(sp); n.set('sort', k); n.set('dir', q.sort === k && q.dir === 'asc' ? 'desc' : 'asc'); setSp(n, { replace: true }); };
  const opts = (m: Record<string, string>) => Object.entries(m).map(([value, label]) => ({ value, label }));
  const filtered = [q.q, q.category, q.verification, q.permit, q.block, q.application].some(Boolean);
  return <>
    <PageHeader title="Vendors" sub="Search, filter and manage the full vendor lifecycle." demo actions={<Link to="/admin/vendors/new" className="btn-primary"><Plus className="h-4 w-4" />Add vendor</Link>} />
    <Card pad={false}>
      <div className="flex flex-wrap items-center gap-2 border-b border-line p-4"><SearchBox value={q.q} onChange={(v) => set('q', v)} placeholder="Search name, vendor ID or stall" />
        <Select value={q.category} onChange={(v) => set('category', v)} placeholder="All categories" options={VENDOR_CATEGORIES.map((c) => ({ value: c, label: c }))} />
        <Select value={q.verification} onChange={(v) => set('verification', v)} placeholder="Any verification" options={opts(LABELS.verification)} />
        <Select value={q.permit} onChange={(v) => set('permit', v)} placeholder="Any permit status" options={opts(LABELS.permit)} />
        <Select value={q.block} onChange={(v) => set('block', v)} placeholder="All blocks" options={(meta?.blocks ?? []).map((b: string) => ({ value: b, label: `Block ${b}` }))} />
        <Select value={q.application} onChange={(v) => set('application', v)} placeholder="Any application status" options={opts(LABELS.application)} />
        {filtered && <button className="btn-ghost" onClick={() => setSp({}, { replace: true })}>Clear</button>}</div>
      {error ? <div className="p-4"><ErrorBox error={error} /></div> : !data ? <Loading /> : <div className="p-2">
        <DataTable sort={q.sort} dir={q.dir as any} onSort={onSort} rows={data.items} onRow={(r: any) => nav(`/admin/vendors/${r.id}`)} empty={<p className="py-12 text-center text-sm text-muted">No vendors match these filters.</p>}
          cols={[{ key: 'id', header: 'Vendor ID', sort: 'id', render: (r: any) => <span className="font-mono text-xs">{r.id}</span> }, { key: 'name', header: 'Vendor name', sort: 'name', render: (r: any) => <><b>{r.name}</b><span className="block text-xs text-muted">{r.business}</span></> },
            { key: 'category', header: 'Trade category', sort: 'category' }, { key: 'stallId', header: 'Stall', render: (r: any) => r.stallId ?? '—' }, { key: 'applicationStatus', header: 'Application', render: (r: any) => <Status kind="application" value={r.applicationStatus} /> },
            { key: 'permitRef', header: 'Permit reference', render: (r: any) => <><span className="font-mono text-xs">{r.permitRef ?? '—'}</span>{r.permitRef && <span className="mt-0.5 block"><Status kind="permit" value={r.permitStatus} /></span>}</> }, { key: 'verification', header: 'Verification', render: (r: any) => <Status kind="verification" value={r.verification} /> },
            { key: 'updatedAt', header: 'Last updated', sort: 'updatedAt', render: (r: any) => fmtDate(r.updatedAt) },
            { key: 'actions', header: 'Actions', render: (r: any) => <div className="flex gap-1" onClick={(e) => e.stopPropagation()}><Link to={`/admin/vendors/${r.id}`} className="btn-ghost !px-2 !py-1" aria-label={`View ${r.name}`}><Eye className="h-4 w-4" /></Link><button className="btn-ghost !px-2 !py-1" aria-label={`Edit ${r.name}`} disabled={r.applicationStatus === 'deactivated'} onClick={() => setEdit(r)}><Pencil className="h-4 w-4" /></button></div> }]} />
        <Pager page={data.page} pageSize={data.pageSize} total={data.total} onPage={(p) => set('page', String(p))} /></div>}
    </Card><p className="mt-3 text-xs text-muted"><DemoTag /> Vendor names and records are synthetic. Full contact details are never stored in this demo.</p>
    <FormModal open={!!edit} onClose={() => setEdit(null)} title={`Edit ${edit?.name ?? ''}`} initial={edit ? { name: edit.name, business: edit.business, category: edit.category, products: (edit.products ?? []).join(', '), schedule: edit.schedule } : {}}
      fields={[{ name: 'name', label: 'Vendor name', required: true }, { name: 'business', label: 'Business name', required: true }, { name: 'category', label: 'Trade category', type: 'select', options: VENDOR_CATEGORIES.map((c) => ({ value: c, label: c })) }, { name: 'products', label: 'Products', hint: 'Comma separated' }, { name: 'schedule', label: 'Operating schedule' }]}
      onSubmit={(v) => run('put', `/vendors/${edit.id}`, v, 'Vendor updated')} /></>;
}
