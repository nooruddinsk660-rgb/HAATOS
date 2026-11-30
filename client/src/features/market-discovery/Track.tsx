import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Search } from 'lucide-react';
import { LABELS, type ReportStatus } from '@shared/types';
import { useGet } from '@/hooks/useApi';
import { ErrorBox, Loading, Status, Timeline } from '@/components/ui';

export function Track() {
  const { tracking } = useParams(); const nav = useNavigate(); const [v, setV] = useState(tracking ?? ''); const { data: r, error } = useGet<any>(tracking ? `/public/reports/${tracking}` : null);
  return <div className="mx-auto max-w-xl px-4 py-8"><h1>Track a report</h1><p className="mt-1 text-sm text-muted">Enter the reference you received, for example HT-123456.</p>
    <form className="mt-4 flex gap-2" onSubmit={(e) => { e.preventDefault(); v.trim() && nav(`/track/${v.trim().toUpperCase()}`); }}><div className="relative flex-1"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" /><input className="input !pl-9" aria-label="Tracking reference" value={v} onChange={(e) => setV(e.target.value)} placeholder="HT-123456" /></div><button className="btn-green">Track</button></form>
    {tracking && (error ? <div className="mt-5"><ErrorBox error={error} /></div> : !r ? <Loading /> : <div className="card mt-5 p-5"><div className="flex items-start justify-between gap-3"><div><p className="font-mono text-sm text-muted">{r.tracking}</p><h2>{LABELS.reportCategory[r.category as keyof typeof LABELS.reportCategory]}</h2><p className="text-sm text-muted">{r.facility}</p></div><Status kind="report" value={r.status} /></div>
      {r.resolutionRemarks && <p className="mt-3 rounded-lg bg-[#DCE8E1] p-3 text-sm"><b>Outcome:</b> {r.resolutionRemarks}</p>}<div className="mt-5"><Timeline items={[...r.timeline].reverse().map((t: any) => ({ at: t.at, title: LABELS.report[t.to as ReportStatus], sub: t.remarks }))} /></div></div>)}</div>;
}
export function BookingStatus() {
  const { id } = useParams(); const { data: b, error } = useGet<any>(`/culture/bookings/${id}`);
  if (!b) return <div className="mx-auto max-w-xl p-6">{error ? <ErrorBox error={error} /> : <Loading />}</div>;
  return <div className="mx-auto max-w-xl px-4 py-8"><h1>Your request</h1><div className="card mt-4 p-5"><div className="flex items-start justify-between"><div><p className="font-mono text-sm text-muted">{b.id}</p><h2>{b.experience}</h2><p className="text-sm text-muted">{new Date(b.date).toLocaleDateString('en-IN', { dateStyle: 'long' })} · party of {b.party}</p></div><Status kind="booking" value={b.status} /></div>
    <p className="mt-3 text-sm">{b.status === 'pending' ? 'Waiting for the host to review. This is not a confirmed booking yet.' : b.status === 'accepted' ? 'The host has accepted your request.' : b.status === 'declined' ? 'The host could not accept this request. See the note below.' : b.status === 'completed' ? 'This experience has taken place. Thank you for visiting.' : 'This request is closed.'}</p><div className="mt-4"><Timeline items={[...b.history].reverse().map((h: any) => ({ at: h.at, title: h.action, sub: h.remarks }))} /></div></div><Link to="/culture" className="mt-4 inline-block text-sm font-semibold text-terracotta-ink">More experiences</Link></div>;
}
