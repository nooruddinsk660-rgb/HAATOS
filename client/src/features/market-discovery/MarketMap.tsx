import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Flag, MapPin } from 'lucide-react';
import { LABELS } from '@shared/types';
import { useGet } from '@/hooks/useApi';
import { Loading, Status, DemoTag } from '@/components/ui';
import { FacilityLegend, FloorPlan, StallLegend } from '@/features/stalls/FloorPlan';

export default function MarketMap() {
  const [sp] = useSearchParams(); const { data: m } = useGet<any>('/public/market'); const [sel, setSel] = useState<string | null>(sp.get('stall')); const [fac, setFac] = useState<string | null>(null); const [q, setQ] = useState(''); const [type, setType] = useState('');
  const { data: s } = useGet<any>(sel ? `/public/stalls/${sel}` : null);
  const dim = useMemo(() => { const n = q.trim().toLowerCase(); return n ? (x: any) => !(`${x.id} ${x.business ?? ''} ${x.category ?? ''}`.toLowerCase().includes(n)) : undefined; }, [q]);
  if (!m) return <Loading />;
  const facs = m.facilities.filter((f: any) => !type || f.type === type); const f = fac ? m.facilities.find((x: any) => x.id === fac) : null;
  return <div className="mx-auto max-w-6xl px-4 py-8"><h1>Market map</h1><p className="mt-1 text-sm text-muted">{m.market.name}. A schematic plan, not to scale.</p>
    <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]"><div className="card p-4"><div className="mb-3 flex flex-wrap gap-2"><input className="input max-w-xs" type="search" placeholder="Find a vendor, product or stall" aria-label="Find a vendor, product or stall" value={q} onChange={(e) => setQ(e.target.value)} />
      <select className="input w-auto" aria-label="Show facilities" value={type} onChange={(e) => setType(e.target.value)}><option value="">All facilities</option>{Object.entries(LABELS.facility).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div>
      <FloorPlan stalls={m.stalls} facilities={facs} selected={sel} onSelect={(id) => { setSel(id); setFac(null); }} onFacility={(id) => { setFac(id); setSel(null); }} selectedFacility={fac} dim={dim} /><div className="mt-3 space-y-2"><StallLegend /><FacilityLegend /></div><p className="mt-2 text-xs text-muted"><DemoTag /> Illustrative layout.</p></div>
      <aside aria-live="polite" className="space-y-4">
        {s && <div className="card p-5"><h2>Stall {s.id}</h2><p className="mt-1 text-sm"><Status kind="stall" value={s.status} /></p>{s.vendor ? <><p className="mt-3 font-semibold">{s.vendor.business}</p><p className="text-sm text-muted">{s.vendor.category}</p><p className="mt-2 text-sm">{s.vendor.products.join(', ')}</p><Link to={`/discover/vendors/${s.vendor.id}`} className="btn-green mt-4 w-full">Vendor details</Link></> : <p className="mt-3 text-sm text-muted">No public vendor listing for this stall.</p>}</div>}
        {f && <div className="card p-5"><h2>{f.name}</h2><p className="text-sm text-muted">{f.typeLabel}{f.accessible ? ' · accessible' : ''}</p><p className="mt-2"><Status kind="facility" value={f.status} /></p><Link to={`/report/${f.id}`} className="btn-primary mt-4 w-full"><Flag className="h-4 w-4" />Report a problem here</Link></div>}
        {!s && !f && <div className="card p-5 text-sm text-muted"><MapPin className="mb-2 h-5 w-5 text-forest" />Select a stall to see who trades there, or a facility marker to find toilets, water points and parking.</div>}
        <Link to="/report" className="btn-ghost w-full"><Flag className="h-4 w-4" />Report a facility problem</Link></aside></div></div>;
}
