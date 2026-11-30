import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, UserCheck, ArrowRightCircle, RotateCcw } from 'lucide-react';
import { LABELS, type ReportStatus } from '@shared/types';
import { useGet, useAct } from '@/hooks/useApi';
import { useAuth } from '@/store/auth';
import { Card, ErrorBox, FormModal, KV, Loading, PageHeader, Status, Timeline } from '@/components/ui';
import { fmtDateTime } from '@/utils/format';

const NEXT: Record<ReportStatus, ReportStatus[]> = { reported: ['assigned', 'rejected'], assigned: ['in_progress', 'rejected', 'resolved'], in_progress: ['resolved', 'assigned'], resolved: ['reopened'], reopened: ['assigned', 'in_progress', 'resolved', 'rejected'], rejected: ['reopened'] };
export const STAFF = ['Supervisor A (demo)', 'Supervisor B (demo)', 'Electrical team', 'Sanitation team', 'Drainage team', 'Water works', 'Engineering team'];
export default function ReportDetail() {
  const { id } = useParams(); const { user } = useAuth(); const admin = user?.role === 'admin'; const { run } = useAct(); const { data: r, error } = useGet<any>(`/reports/${id}`); const [dlg, setDlg] = useState<null | 'assign' | 'status'>(null);
  if (!r) return error ? <ErrorBox error={error} /> : <Loading />;
  const closed = ['resolved', 'rejected'].includes(r.status); const options = NEXT[r.status as ReportStatus].filter((s) => admin || s !== 'reopened').filter((s) => s !== 'assigned' || !!r.assignedTo);
  return <><PageHeader title={LABELS.reportCategory[r.category as keyof typeof LABELS.reportCategory]} sub={<><span className="font-mono">{r.tracking}</span> · {r.facilityName} · reported {fmtDateTime(r.createdAt)}</>} demo actions={<>
    <Link to="/admin/reports" className="btn-ghost"><ArrowLeft className="h-4 w-4" />All reports</Link>{!closed && <button className="btn-ghost" onClick={() => setDlg('assign')}><UserCheck className="h-4 w-4" />{r.assignedTo ? 'Reassign' : 'Assign'}</button>}
    {options.length > 0 && <button className="btn-primary" onClick={() => setDlg('status')}>{r.status === 'resolved' || r.status === 'rejected' ? <RotateCcw className="h-4 w-4" /> : <ArrowRightCircle className="h-4 w-4" />}{closed ? 'Reopen' : 'Update status'}</button>}</>} />
    <div className="grid gap-5 lg:grid-cols-3"><div className="space-y-5 lg:col-span-1"><Card title="Details"><dl><KV k="Status" v={<Status kind="report" value={r.status} />} /><KV k="Priority" v={<Status kind="priority" value={r.priority} />} /><KV k="Assigned to" v={r.assignedTo ?? 'Unassigned'} /><KV k="Pending" v={closed ? '—' : `${r.ageDays} days`} /><KV k="Source" v={r.reporter === 'public' ? 'Public (QR)' : r.reporter} /></dl><p className="mt-3 text-sm">{r.description}</p>{r.resolutionRemarks && <p className="mt-3 rounded-lg bg-[#DCE8E1] p-3 text-sm"><b>Completion remarks:</b> {r.resolutionRemarks}</p>}</Card>
      {r.photo && <Card title="Photograph">{r.photo.dataUrl ? <img src={r.photo.dataUrl} alt="Submitted by the reporter" className="max-h-64 rounded-lg" /> : <p className="text-sm text-muted">{r.photo.name} ({Math.round(r.photo.size / 1024)} KB)</p>}</Card>}</div>
      <Card title="Status timeline" className="lg:col-span-2"><Timeline items={[...r.timeline].reverse().map((t: any) => ({ at: t.at, title: <>{t.from ? <>{LABELS.report[t.from as ReportStatus]} → </> : null}{LABELS.report[t.to as ReportStatus]}</>, sub: <>{t.by}{t.remarks ? ` — ${t.remarks}` : ''}</> }))} /></Card></div>
    <FormModal open={dlg === 'assign'} onClose={() => setDlg(null)} title="Assign report" initial={{ assignedTo: r.assignedTo ?? '', priority: r.priority }} submitLabel="Assign" fields={[{ name: 'assignedTo', label: 'Assign to', type: 'select', required: true, options: STAFF.map((s) => ({ value: s, label: s })) }, { name: 'priority', label: 'Priority', type: 'select', options: [{ value: 'low', label: 'Low' }, { value: 'medium', label: 'Medium' }, { value: 'high', label: 'High' }] }]} onSubmit={(b) => run('post', `/reports/${r.id}/assign`, b, 'Report assigned')} />
    <FormModal open={dlg === 'status'} onClose={() => setDlg(null)} title={closed ? 'Reopen report' : 'Update status'} submitLabel="Save" initial={{ status: closed ? 'reopened' : '', remarks: '' }} intro="Resolving needs completion remarks; rejecting or reopening needs a reason. Every change is added to the timeline."
      fields={[{ name: 'status', label: 'New status', type: 'select', required: true, options: options.map((s) => ({ value: s, label: LABELS.report[s] })) }, { name: 'remarks', label: 'Remarks', type: 'textarea', hint: 'Required for Resolved, Rejected and Reopened' }]} onSubmit={(b) => run('post', `/reports/${r.id}/status`, b, 'Status updated')} /></>;
}
