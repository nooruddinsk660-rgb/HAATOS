import { useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { Link } from 'react-router-dom';
import { VENDOR_CATEGORIES } from '@shared/types';
import { useGet, useAct } from '@/hooks/useApi';
import { Card, DataTable, DemoTag, ErrorBox, Loading, PageHeader, Pager, SearchBox, Select } from '@/components/ui';

export default function Directory() {
  const [q, setQ] = useState(''); const [category, setCategory] = useState(''); const [page, setPage] = useState(1); const { run } = useAct();
  const { data, error } = useGet<any>('/vendors', { application: 'approved', q, category, page, pageSize: 20, sort: 'business', dir: 'asc' });
  return <><PageHeader title="Market directory" sub="Control which approved vendors appear in the public directory. Vendors can also change this themselves from their portal." demo />
    <Card pad={false}><div className="flex flex-wrap gap-2 border-b border-line p-4"><SearchBox value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Search vendor or stall" /><Select value={category} onChange={(v) => { setCategory(v); setPage(1); }} placeholder="All categories" options={VENDOR_CATEGORIES.map((c) => ({ value: c, label: c }))} /></div>
      {error ? <div className="p-4"><ErrorBox error={error} /></div> : !data ? <Loading /> : <div className="p-2"><DataTable rows={data.items} cols={[{ key: 'business', header: 'Business', render: (r: any) => <><b>{r.business}</b><span className="block text-xs text-muted">{r.name} · {r.id}</span></> }, { key: 'category', header: 'Category' }, { key: 'stallId', header: 'Stall', render: (r: any) => r.stallId ?? '—' }, { key: 'products', header: 'Products', render: (r: any) => <span className="text-xs">{r.products.join(', ')}</span> },
        { key: 'listed', header: 'Public listing', render: (r: any) => <label className="inline-flex cursor-pointer items-center gap-2"><input type="checkbox" className="h-4 w-4 accent-[#24483B]" checked={r.listPublic} onChange={(e) => run('put', `/vendors/${r.id}`, { listPublic: e.target.checked }, e.target.checked ? 'Listed publicly' : 'Hidden from the public directory')} /><span className="text-xs">{r.listPublic ? 'Listed' : 'Hidden'}</span></label> },
        { key: 'view', header: '', render: (r: any) => r.listPublic ? <Link to={`/discover/vendors/${r.id}`} className="btn-ghost !px-2 !py-1" aria-label={`Preview ${r.business}`}><ExternalLink className="h-4 w-4" /></Link> : null }]} /><Pager page={data.page} pageSize={data.pageSize} total={data.total} onPage={setPage} /></div>}</Card>
    <p className="mt-3 text-xs text-muted"><DemoTag /> Contact details are never published unless the vendor chooses to.</p></>;
}
