import { useState } from 'react';
import { Download, Printer } from 'lucide-react';
import { VENDOR_CATEGORIES, LABELS } from '@shared/types';
import { useGet } from '@/hooks/useApi';
import { useRange } from '@/store/range';
import { api, downloadCSV } from '@/services/api';
import { Card, DataTable, DemoTag, ErrorBox, Loading, PageHeader, SearchBox, Select } from '@/components/ui';
import { cx } from '@/utils/format';

const FILTER: Record<string, { label: string; options: { value: string; label: string }[] } | undefined> = {
  'vendor-registration': { label: 'All categories', options: VENDOR_CATEGORIES.map((c) => ({ value: c, label: c })) }, 'stall-occupancy': { label: 'Any stall status', options: Object.entries(LABELS.stall).map(([value, label]) => ({ value, label })) },
  'fee-reconciliation': { label: 'Any status', options: Object.entries(LABELS.recon).map(([value, label]) => ({ value, label })) }, 'facility-issues': { label: 'Any issue type', options: Object.entries(LABELS.reportCategory).map(([value, label]) => ({ value, label })) }, 'cultural-bookings': { label: 'Any status', options: Object.entries(LABELS.booking).map(([value, label]) => ({ value, label })) },
};
export default function ReportCentre() {
  const { from, to } = useRange(); const { data: list } = useGet<{ key: string; title: string }[]>('/reports-centre'); const [key, setKey] = useState('vendor-registration'); const [q, setQ] = useState(''); const [category, setCategory] = useState(''); const [sort, setSort] = useState<number | ''>(''); const [dir, setDir] = useState<'asc' | 'desc'>('asc');
  const params = { from, to, q, category, sort: sort === '' ? undefined : sort, dir }; const { data: rep, error } = useGet<any>(`/reports-centre/${key}`, params); const flt = FILTER[key];
  const choose = (k: string) => { setKey(k); setCategory(''); setQ(''); setSort(''); };
  return <><PageHeader title="Reports" sub="Operational and financial reports with filters, CSV export and a printable layout." demo actions={<><button className="btn-ghost" onClick={async () => downloadCSV(await api.get(`/reports-centre/${key}`, { ...params, csv: 1 }))}><Download className="h-4 w-4" />Export CSV</button><button className="btn-ghost" onClick={() => window.print()}><Printer className="h-4 w-4" />Print</button></>} />
    <div className="grid gap-5 lg:grid-cols-[240px_1fr]"><nav aria-label="Reports" className="no-print card h-fit p-2">{(list ?? []).map((r) => <button key={r.key} onClick={() => choose(r.key)} aria-current={key === r.key} className={cx('block w-full rounded-lg px-3 py-2 text-left text-sm font-medium', key === r.key ? 'bg-forest text-white' : 'hover:bg-ivory')}>{r.title}</button>)}</nav>
      <div>{error ? <ErrorBox error={error} /> : !rep ? <Loading /> : <Card pad={false}><header className="border-b border-line px-5 py-4"><h2>{rep.title}</h2><p className="text-sm text-muted">{rep.description}</p><div className="mt-3 flex flex-wrap gap-2">{rep.summary.map((s: any) => <span key={s.label} className="rounded-lg bg-ivory px-3 py-1.5 text-sm"><span className="text-muted">{s.label}:</span> <b>{s.value}</b></span>)}</div></header>
        <div className="no-print flex flex-wrap gap-2 border-b border-line p-4"><SearchBox value={q} onChange={setQ} placeholder="Search this report" />{flt && <Select value={category} onChange={setCategory} placeholder={flt.label} options={flt.options} />}</div>
        <div className="p-2"><DataTable rows={rep.rows.slice(0, 200)} empty={<p className="py-10 text-center text-sm text-muted">No rows for these filters.</p>} sort={sort === '' ? undefined : String(sort)} dir={dir} onSort={(k) => { const i = Number(k); setDir(sort === i && dir === 'asc' ? 'desc' : 'asc'); setSort(i); }} cols={rep.columns.map((c: string, i: number) => ({ key: String(i), header: c, sort: String(i), render: (r: any[]) => String(r[i] ?? '—') }))} /></div>
        <p className="px-5 pb-4 text-xs text-muted">{rep.rows.length > 200 ? `Showing 200 of ${rep.rows.length} rows on screen. CSV export includes all rows.` : `${rep.rows.length} rows.`} <DemoTag /></p></Card>}</div></div></>;
}
