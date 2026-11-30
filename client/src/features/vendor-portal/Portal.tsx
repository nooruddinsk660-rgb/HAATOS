import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Info, MapPin, FileCheck2, Flag, Plus } from 'lucide-react';
import { CULTURE_CATEGORIES } from '@shared/types';
import { useGet, useAct } from '@/hooks/useApi';
import { Badge, Card, DemoTag, ErrorBox, FormModal, KV, Loading, Status, Empty } from '@/components/ui';
import { fmtDate, inr } from '@/utils/format';

function useMe() { return useGet<any>('/vendor/me'); }
const Frame = ({ title, sub, children }: { title: string; sub?: string; children: React.ReactNode }) => <div className="space-y-4"><div><h1>{title}</h1>{sub && <p className="mt-1 text-sm text-muted">{sub}</p>}</div>{children}</div>;

export function VendorHome() {
  const { data: m, error } = useMe(); if (!m) return error ? <ErrorBox error={error} /> : <Loading />; const v = m.vendor;
  return <Frame title={`Hello, ${v.name.split(' ')[0]}`} sub={v.business}>
    {m.reminders.map((r: any, i: number) => <div key={i} role="alert" className={`flex gap-3 rounded-xl border p-3 text-sm ${r.level === 'danger' ? 'border-danger/40 bg-[#F8E7E4]' : 'border-warning/40 bg-[#F4E6C3]/60'}`}><AlertTriangle className="h-5 w-5 shrink-0" />{r.text}</div>)}
    <div className="grid gap-4 sm:grid-cols-2"><Card title="My stall"><div className="flex items-center gap-3"><span className="flex h-14 w-14 items-center justify-center rounded-xl bg-forest font-serif text-xl font-bold text-white">{m.stall?.id ?? '—'}</span><div><p className="font-semibold">{m.stall ? `Block ${m.stall.block}` : 'No stall allocated'}</p>{m.stall && <Status kind="stall" value={m.stall.status} />}</div></div>{m.stall && <Link className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-terracotta-ink" to={`/market-map?stall=${m.stall.id}`}><MapPin className="h-4 w-4" />See on the market map</Link>}</Card>
      <Card title="Permit"><dl><KV k="Reference" v={<span className="font-mono">{v.permitRef ?? '—'}</span>} /><KV k="Status" v={<Status kind="permit" value={v.permitStatus} />} /><KV k="Valid until" v={fmtDate(v.permitExpiry)} /></dl></Card></div>
    <Card title="My details"><dl><KV k="Application" v={<Status kind="application" value={v.applicationStatus} />} /><KV k="Verification" v={<Status kind="verification" value={v.verification} />} /><KV k="Category" v={v.category} /><KV k="Phone (masked)" v={v.contactMasked} /></dl><p className="mt-2 text-xs text-muted">You cannot change fees or stall allocation. Contact the market office for those.</p></Card>
    <Card title="Notices">{m.notices.map((n: any) => <div key={n.id} className="border-b border-line py-2.5 text-sm last:border-0"><b>{n.title}</b><p className="text-muted">{n.body}</p></div>)}</Card>
    <Link to="/report" className="btn-ghost w-full"><Flag className="h-4 w-4" />Report a facility problem</Link><p className="text-center text-xs text-muted"><DemoTag /></p></Frame>;
}
export function VendorFees() {
  const { data: m, error } = useMe(); if (!m) return error ? <ErrorBox error={error} /> : <Loading />;
  return <Frame title="Fees and receipts" sub="Read-only. Fees are set by the authorised administrator.">
    <Card title="Authorised fee schedule">{m.feeSchedule ? <><p className="font-serif text-2xl font-semibold text-forest">{inr(m.feeSchedule.amount)} <span className="text-base font-normal text-muted">{m.feeSchedule.unit}</span></p><p className="text-sm">{m.feeSchedule.name}</p><p className="mt-1 text-xs text-muted">Authorising reference: <span className="font-mono">{m.feeSchedule.authRef}</span></p></> : <Empty title="No fee schedule applies yet" hint="One appears once you have a stall." />}</Card>
    <Card title="Receipt history" pad={false}>{m.receipts.length === 0 ? <Empty title="No receipts" /> : <ul className="divide-y divide-line">{m.receipts.map((r: any) => <li key={r.id} className="flex items-center justify-between gap-3 px-5 py-3 text-sm"><div><b className="font-mono text-xs">{r.id}</b><p className="text-xs text-muted">{fmtDate(r.date)}</p></div><div className="text-right"><b>{inr(r.amount)}</b><div><Status kind="recon" value={r.recon} /></div></div></li>)}</ul>}</Card>
    <p className="flex gap-2 rounded-lg bg-mustard/15 p-3 text-xs"><Info className="h-4 w-4 shrink-0" />Receipts here are simulated for demonstration. No payment has been made through HAATOS.</p></Frame>;
}
export function VendorListing() {
  const { data: m, error } = useMe(); const { run, busy } = useAct(); const [f, setF] = useState<any>(null);
  if (!m) return error ? <ErrorBox error={error} /> : <Loading />; const v = m.vendor; const cur = f ?? { description: v.description, products: v.products.join(', '), schedule: v.schedule, listPublic: v.listPublic, contactPublic: v.contactPublic };
  return <Frame title="My public listing" sub="What shoppers see in the market directory.">
    <Card><form className="space-y-4" onSubmit={async (e) => { e.preventDefault(); await run('put', '/vendor/listing', cur, 'Listing saved'); setF(null); }}>
      <label className="block"><span className="label">About your business</span><textarea className="input min-h-[96px]" value={cur.description} onChange={(e) => setF({ ...cur, description: e.target.value })} /></label>
      <label className="block"><span className="label">Products</span><input className="input" value={cur.products} onChange={(e) => setF({ ...cur, products: e.target.value })} /><span className="mt-1 block text-xs text-muted">Comma separated</span></label>
      <label className="block"><span className="label">Operating schedule</span><input className="input" value={cur.schedule} onChange={(e) => setF({ ...cur, schedule: e.target.value })} /></label>
      <label className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-1 h-4 w-4 accent-[#24483B]" checked={cur.listPublic} onChange={(e) => setF({ ...cur, listPublic: e.target.checked })} /><span>Show my business in the public directory</span></label>
      <label className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-1 h-4 w-4 accent-[#24483B]" checked={cur.contactPublic} onChange={(e) => setF({ ...cur, contactPublic: e.target.checked })} /><span>Show my masked phone number publicly<span className="block text-xs text-muted">Off by default. Only the masked form is ever shown.</span></span></label>
      <button className="btn-primary w-full sm:w-auto" disabled={busy || !f}>Save listing</button></form></Card>
    <Link to={`/discover/vendors/${v.id}`} className="btn-ghost w-full"><FileCheck2 className="h-4 w-4" />Preview what visitors see</Link></Frame>;
}
export function VendorExperiences() {
  const { data: m, error } = useMe(); const { run } = useAct(); const [dlg, setDlg] = useState<null | 'new' | { decline: any }>(null);
  if (!m) return error ? <ErrorBox error={error} /> : <Loading />;
  const act = (b: any, status: string, remarks?: string) => run('post', `/vendor/bookings/${b.id}/status`, { status, remarks }, `Request ${status}`);
  return <Frame title="Cultural experiences" sub="Offer a craft demonstration or workshop and respond to visitor requests.">
    <button className="btn-primary w-full sm:w-auto" onClick={() => setDlg('new')}><Plus className="h-4 w-4" />Propose an experience</button>
    <Card title="My experiences">{m.experiences.length === 0 ? <Empty title="Nothing yet" hint="Propose one. A coordinator reviews it and records your consent before it is published." /> : <ul className="divide-y divide-line">{m.experiences.map((e: any) => <li key={e.id} className="flex items-center justify-between gap-3 py-3 text-sm"><div><b>{e.name}</b><p className="text-xs text-muted">{e.category} · {e.durationMins} min</p></div>{e.approved ? <Badge tone="g" dot>Published</Badge> : <Badge tone="m" dot>In review</Badge>}</li>)}</ul>}</Card>
    <Card title="Visitor requests">{m.bookings.length === 0 ? <Empty title="No requests yet" /> : <ul className="divide-y divide-line">{m.bookings.map((b: any) => <li key={b.id} className="py-3 text-sm"><div className="flex items-start justify-between gap-2"><div><b>{b.experience}</b><p className="text-xs text-muted">{fmtDate(b.date)} · {b.visitorName} · party of {b.party}</p>{b.note && <p className="mt-1 text-xs">“{b.note}”</p>}</div><Status kind="booking" value={b.status} /></div>
      <div className="mt-2 flex gap-2">{b.status === 'pending' && <><button className="btn-green !py-1 text-xs" onClick={() => act(b, 'accepted')}>Accept</button><button className="btn-ghost !py-1 text-xs" onClick={() => setDlg({ decline: b })}>Decline</button></>}{b.status === 'accepted' && <button className="btn-green !py-1 text-xs" onClick={() => act(b, 'completed')}>Mark completed</button>}</div></li>)}</ul>}</Card>
    <FormModal open={dlg === 'new'} onClose={() => setDlg(null)} title="Propose an experience" intro="Prices and details are yours to set. It stays unpublished until a coordinator reviews it." fields={[{ name: 'name', label: 'Name', required: true }, { name: 'category', label: 'Category', type: 'select', required: true, options: CULTURE_CATEGORIES.map((c) => ({ value: c, label: c })) }, { name: 'description', label: 'What visitors will do', type: 'textarea', required: true }, { name: 'location', label: 'Where in the market', required: true }, { name: 'durationMins', label: 'Duration (minutes)', type: 'number', required: true }, { name: 'price', label: 'Price per person (INR)', type: 'number', hint: 'Leave blank if free or on request' }, { name: 'languages', label: 'Languages', required: true, hint: 'Comma separated' }, { name: 'capacity', label: 'People per session', type: 'number', required: true }, { name: 'availableDates', label: 'Dates you can host', required: true, hint: 'Comma separated, YYYY-MM-DD' }]}
      onSubmit={(b) => run('post', '/vendor/experience-requests', { ...b, price: b.price === '' ? undefined : b.price, availableDates: String(b.availableDates ?? '').split(',').map((x: string) => x.trim()).filter(Boolean) }, 'Proposal submitted')} />
    <FormModal open={!!(dlg as any)?.decline} onClose={() => setDlg(null)} title="Decline request" danger submitLabel="Decline" fields={[{ name: 'remarks', label: 'Reason for the visitor', type: 'textarea', required: true }]} onSubmit={(b) => act((dlg as any).decline, 'declined', b.remarks)} /></Frame>;
}
export function VendorSupport() {
  const { data: m, error } = useMe(); const { run } = useAct(); const [open, setOpen] = useState(false);
  if (!m) return error ? <ErrorBox error={error} /> : <Loading />;
  return <Frame title="Support and grievances" sub="Tell the market office about a problem. You will see replies here.">
    <button className="btn-primary w-full sm:w-auto" onClick={() => setOpen(true)}><Plus className="h-4 w-4" />Raise a grievance</button>
    <Card title="My requests">{m.grievances.length === 0 ? <Empty title="No requests" /> : <ul className="divide-y divide-line">{m.grievances.map((g: any) => <li key={g.id} className="py-3 text-sm"><div className="flex items-start justify-between gap-2"><b>{g.subject}</b><Status kind="grievance" value={g.status} /></div><p className="mt-1 text-muted">{g.body}</p>{g.response && <p className="mt-2 rounded-lg bg-[#DCE8E1] p-2.5"><b>Reply:</b> {g.response}</p>}<p className="mt-1 text-xs text-muted">{g.id} · {fmtDate(g.createdAt)}</p></li>)}</ul>}</Card>
    <Link to="/report" className="btn-ghost w-full"><Flag className="h-4 w-4" />Report a broken facility</Link>
    <FormModal open={open} onClose={() => setOpen(false)} title="Raise a grievance" fields={[{ name: 'subject', label: 'Subject', required: true }, { name: 'body', label: 'What happened?', type: 'textarea', required: true }]} onSubmit={(b) => run('post', '/vendor/grievances', b, 'Grievance submitted')} /></Frame>;
}
