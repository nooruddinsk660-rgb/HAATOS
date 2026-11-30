import { Link, useSearchParams } from 'react-router-dom';
import { Accessibility } from 'lucide-react';
import { VENDOR_CATEGORIES } from '@shared/types';
import { useGet } from '@/hooks/useApi';
import { Empty, Loading, SearchBox, Select } from '@/components/ui';
import { VendorCard } from './shared';

export default function Discover() {
  const [sp, setSp] = useSearchParams(); const g = (k: string) => sp.get(k) ?? ''; const set = (k: string, v: string) => { const n = new URLSearchParams(sp); v ? n.set(k, v) : n.delete(k); setSp(n, { replace: true }); };
  const q = g('q'); const { data: vendors } = useGet<any[]>('/public/vendors', { q, category: g('category'), block: g('block'), availability: g('availability'), cultural: g('cultural') });
  const { data: found } = useGet<any>(q.trim().length >= 2 ? '/public/search' : null, { q }); const { data: market } = useGet<any>(g('access') ? '/public/market' : null);
  return <div className="mx-auto max-w-6xl px-4 py-8"><h1>Discover the market</h1><p className="mt-1 text-sm text-muted">Search vendors, products, facilities and experiences.</p>
    <div className="mt-5 flex flex-wrap gap-2" role="search"><SearchBox value={q} onChange={(v) => set('q', v)} placeholder="Search vendor, product, craft, food or facility" />
      <Select value={g('category')} onChange={(v) => set('category', v)} placeholder="All categories" options={VENDOR_CATEGORIES.map((c) => ({ value: c, label: c }))} /><Select value={g('block')} onChange={(v) => set('block', v)} placeholder="Any market section" options={['A', 'B', 'C', 'D', 'E', 'F'].map((b) => ({ value: b, label: `Block ${b}` }))} />
      <Select value={g('availability')} onChange={(v) => set('availability', v)} placeholder="Open or unavailable" options={[{ value: 'open', label: 'Open' }, { value: 'unavailable', label: 'Unavailable' }]} />
      <label className="flex items-center gap-2 rounded-lg border border-line bg-white px-3 py-2 text-sm"><input type="checkbox" className="h-4 w-4 accent-[#24483B]" checked={!!g('cultural')} onChange={(e) => set('cultural', e.target.checked ? '1' : '')} />Cultural experience</label>
      <label className="flex items-center gap-2 rounded-lg border border-line bg-white px-3 py-2 text-sm"><input type="checkbox" className="h-4 w-4 accent-[#24483B]" checked={!!g('access')} onChange={(e) => set('access', e.target.checked ? '1' : '')} /><Accessibility className="h-4 w-4" />Accessibility information</label></div>
    {g('access') && <div className="card mt-4 p-4 text-sm" aria-live="polite"><b>Accessible facilities</b>{!market ? <p className="text-muted">Loading…</p> : <ul className="mt-2 list-disc pl-5">{market.facilities.filter((f: any) => f.accessible).map((f: any) => <li key={f.id}>{f.name} — {f.status === 'operational' ? 'working' : 'currently needs attention'}</li>)}</ul>}<p className="mt-2 text-xs text-muted">Step-free routes are marked “Acc” on the <Link to="/market-map" className="underline">market map</Link>. Detailed accessibility audits have not been carried out in this demonstration.</p></div>}
    {found && (found.facilities.length > 0 || found.experiences.length > 0) && <div className="mt-6 grid gap-4 md:grid-cols-2">{found.facilities.length > 0 && <div className="card p-4"><h3 className="mb-2">Facilities</h3><ul className="text-sm">{found.facilities.map((f: any) => <li key={f.id}><Link className="flex justify-between py-1 hover:text-terracotta-ink" to="/market-map"><span>{f.name}</span><span className="text-muted">{f.typeLabel}</span></Link></li>)}</ul></div>}{found.experiences.length > 0 && <div className="card p-4"><h3 className="mb-2">Cultural experiences</h3><ul className="text-sm">{found.experiences.map((e: any) => <li key={e.id}><Link className="flex justify-between py-1 hover:text-terracotta-ink" to={`/culture/${e.id}`}><span>{e.name}</span><span className="text-muted">{e.category}</span></Link></li>)}</ul></div>}</div>}
    <h2 className="mb-3 mt-8 !text-[1.1rem]">Vendors {vendors && <span className="text-sm font-normal text-muted">({vendors.length})</span>}</h2>
    {!vendors ? <Loading /> : vendors.length === 0 ? <Empty title="No vendors match" hint="Try a different word or clear a filter." /> : <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{vendors.slice(0, 60).map((v) => <VendorCard key={v.id} v={v} />)}</div>}</div>;
}
