import { useMemo, useState } from 'react';
import { Eye, EyeOff, QrCode, ClipboardCheck, History, UserPlus, Replace, X } from 'lucide-react';
import { LABELS, type StallStatus } from '@shared/types';
import { useGet, useAct } from '@/hooks/useApi';
import { useAuth } from '@/store/auth';
import { Card, DemoTag, ErrorBox, FormModal, KV, Loading, Modal, PageHeader, Status, Timeline, Empty } from '@/components/ui';
import { FacilityLegend, FloorPlan, StallLegend } from './FloorPlan';
import { QRDialog } from '@/components/QR';
import { fmtDate, fmtDateTime } from '@/utils/format';

export default function Stalls() {
  const { user } = useAuth(); const admin = user?.role === 'admin'; const { run } = useAct();
  const { data: plan, error } = useGet<any>('/stalls'); const [sel, setSel] = useState<string | null>(null); const [layer, setLayer] = useState(true); const [q, setQ] = useState('');
  const { data: s } = useGet<any>(sel ? `/stalls/${sel}` : null); const [dlg, setDlg] = useState<null | 'assign' | 'status' | 'inspect' | 'history' | 'qr'>(null);
  const { data: cands } = useGet<any>(dlg === 'assign' ? '/vendors' : null, { application: 'approved', unallocated: 1, pageSize: 100 });
  const dim = useMemo(() => { const n = q.trim().toLowerCase(); return n ? (x: any) => !(`${x.id} ${x.vendorName ?? ''} ${x.business ?? ''}`.toLowerCase().includes(n)) : undefined; }, [q]);
  if (!plan) return error ? <ErrorBox error={error} /> : <Loading />;
  const statusOptions = (Object.keys(LABELS.stall) as StallStatus[]).filter((k) => k !== 'occupied' && (admin || ['maintenance', 'unavailable', 'available'].includes(k))).map((k) => ({ value: k, label: LABELS.stall[k] }));
  return <>
    <PageHeader title="Stalls and allocation" sub="An illustrative, editable floor plan. Select a stall to see its record and act on it." demo />
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
      <Card pad={false}><div className="flex flex-wrap items-center gap-3 border-b border-line p-4"><input className="input max-w-xs" type="search" placeholder="Find a stall or vendor…" aria-label="Find a stall or vendor" value={q} onChange={(e) => setQ(e.target.value)} />
        <button className="btn-ghost" onClick={() => setLayer(!layer)} aria-pressed={layer}>{layer ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}Facilities</button><div className="ml-auto"><StallLegend counts={plan.counts} /></div></div>
        <div className="p-4"><FloorPlan stalls={plan.stalls} facilities={plan.facilities} showFacilities={layer} selected={sel} onSelect={setSel} dim={dim} />{layer && <div className="mt-3"><FacilityLegend /></div>}<p className="mt-3 text-xs text-muted"><DemoTag /> Schematic plan only. No real map coordinates are used.</p></div></Card>
      <aside aria-live="polite">{!sel ? <Card><Empty title="Select a stall" hint="Choose any stall on the plan to see who occupies it and what you can do." /></Card> : !s ? <Loading /> :
        <Card title={<>Stall {s.id}</>} action={<button aria-label="Close panel" onClick={() => setSel(null)}><X className="h-4 w-4 text-muted" /></button>}>
          <dl><KV k="Block" v={`Block ${s.block}`} /><KV k="Occupancy" v={<Status kind="stall" value={s.status} />} /><KV k="Assigned vendor" v={s.vendor ? <a className="text-terracotta-ink underline" href={`/admin/vendors/${s.vendor.id}`}>{s.vendor.name}</a> : '—'} /><KV k="Business" v={s.vendor?.business} /><KV k="Trade category" v={s.category} /><KV k="Authorised fee ref." v={s.feeRef} /><KV k="Permit" v={s.vendor && <Status kind="permit" value={s.vendor.permitStatus} />} /><KV k="Last inspection" v={fmtDate(s.lastInspection)} />{s.note && <KV k="Note" v={s.note} />}</dl>
          <div className="mt-4 grid gap-2">
            {admin && ['available', 'reserved'].includes(s.status) && <button className="btn-primary" onClick={() => setDlg('assign')}><UserPlus className="h-4 w-4" />Assign vendor</button>}
            <button className="btn-ghost" onClick={() => setDlg('status')}><Replace className="h-4 w-4" />Change status</button><button className="btn-ghost" onClick={() => setDlg('inspect')}><ClipboardCheck className="h-4 w-4" />Record inspection</button>
            <button className="btn-ghost" onClick={() => setDlg('history')}><History className="h-4 w-4" />View history</button><button className="btn-ghost" onClick={() => setDlg('qr')}><QrCode className="h-4 w-4" />Generate stall QR code</button></div>
          {admin && s.status === 'reserved' && <p className="mt-3 text-xs text-muted">Reserved stalls need authorisation. Approve the applicant, then assign.</p>}</Card>}</aside></div>
    {s && <>
      <FormModal open={dlg === 'assign'} onClose={() => setDlg(null)} title={`Assign a vendor to ${s.id}`} submitLabel="Assign" intro="Only approved, verified vendors without a stall are listed. This allocation is logged and needs your authorisation as administrator."
        fields={[{ name: 'vendorId', label: 'Vendor', type: 'select', required: true, options: (cands?.items ?? []).filter((v: any) => !s.vendorId || v.id === s.vendorId || !v.stallId || v.stallId === s.id).map((v: any) => ({ value: v.id, label: `${v.name} · ${v.category} (${v.id})` })) }]} onSubmit={(b) => run('post', `/stalls/${s.id}/assign`, b, `Stall ${s.id} allocated`)} />
      <FormModal open={dlg === 'status'} onClose={() => setDlg(null)} title={`Change status of ${s.id}`} initial={{ status: '', remarks: '' }} submitLabel="Update status" intro={s.status === 'occupied' ? 'Changing status releases the current vendor from this stall.' : undefined}
        fields={[{ name: 'status', label: 'New status', type: 'select', required: true, options: statusOptions.filter((o) => o.value !== s.status) }, { name: 'remarks', label: 'Remarks', type: 'textarea', required: true }]} onSubmit={(b) => run('post', `/stalls/${s.id}/status`, b, 'Status updated')} />
      <FormModal open={dlg === 'inspect'} onClose={() => setDlg(null)} title={`Record inspection — ${s.id}`} submitLabel="Save inspection" fields={[{ name: 'notes', label: 'Inspection notes', type: 'textarea', required: true }]} onSubmit={(b) => run('post', `/stalls/${s.id}/inspection`, b, 'Inspection recorded')} />
      <Modal open={dlg === 'history'} onClose={() => setDlg(null)} title={`History — ${s.id}`}>{s.history.length + s.inspections.length === 0 ? <Empty title="No history yet" /> : <Timeline items={[...s.history.map((h: any) => ({ at: h.at, title: h.action, sub: `${h.userName}${h.detail ? ' — ' + h.detail : ''}` })), ...s.inspections.map((i: any) => ({ at: i.at, title: 'Inspection', sub: `${i.by} — ${i.notes}` }))].sort((a, b) => b.at.localeCompare(a.at))} />}<p className="mt-3 text-xs text-muted">Last inspection {fmtDateTime(s.lastInspection)}</p></Modal>
      <QRDialog open={dlg === 'qr'} onClose={() => setDlg(null)} title={`Stall ${s.id}`} subtitle={s.vendor?.business ?? LABELS.stall[s.status as StallStatus]} path={`/stall/${s.id}`} caption="Scan for stall information" /></>}</>;
}
