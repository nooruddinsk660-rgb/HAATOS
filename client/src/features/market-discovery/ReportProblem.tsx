import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle2, Camera, X, ArrowLeft } from 'lucide-react';
import { publicReportInput } from '@shared/schemas';
import { LABELS } from '@shared/types';
import { api, ApiError } from '@/services/api';
import { useGet } from '@/hooks/useApi';
import { ErrorBox, Field, Loading, Spinner } from '@/components/ui';

// Downscale the photo in the browser so only a small thumbnail is stored.
async function shrink(file: File) {
  const bmp = await createImageBitmap(file); const s = Math.min(1, 640 / Math.max(bmp.width, bmp.height)); const c = document.createElement('canvas'); c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s);
  c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height); return { name: file.name.slice(0, 100), size: file.size, dataUrl: c.toDataURL('image/jpeg', 0.6) };
}
// /report -> choose an asset. /report/:facilityId -> the form a QR sign opens.
export function ReportChooser() {
  const { data } = useGet<any>('/public/market'); const [type, setType] = useState('');
  if (!data) return <Loading />;
  return <div className="mx-auto max-w-3xl px-4 py-8"><h1>Report a facility problem</h1><p className="mt-1 text-sm text-muted">Scanning the QR sign at the facility takes you straight to its form. Or choose it here. No account is needed.</p>
    <select className="input mt-5 max-w-xs" aria-label="Facility type" value={type} onChange={(e) => setType(e.target.value)}><option value="">All facility types</option>{Object.entries(LABELS.facility).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
    <ul className="mt-4 grid gap-2 sm:grid-cols-2">{data.facilities.filter((f: any) => !type || f.type === type).map((f: any) => <li key={f.id}><Link to={`/report/${f.id}`} className="card flex items-center justify-between p-3 text-sm hover:border-terracotta"><span><b className="block">{f.name}</b><span className="text-xs text-muted">{f.typeLabel} · {f.id}</span></span><span className="text-xs font-semibold text-terracotta-ink">Report</span></Link></li>)}</ul></div>;
}
export default function ReportProblem() {
  const { facilityId } = useParams(); const nav = useNavigate(); const { data: fac, error } = useGet<any>(`/public/facilities/${facilityId}`); const [done, setDone] = useState<any>(null); const [busy, setBusy] = useState(false); const [srv, setSrv] = useState(''); const [photo, setPhoto] = useState<any>(null);
  const f = useForm<any>({ resolver: zodResolver(publicReportInput) as any, defaultValues: { facilityId, category: '', description: '', reporterContact: '' } }); const { register, handleSubmit, setError, formState: { errors } } = f; const E = (k: string) => errors[k]?.message as string | undefined;
  if (!fac) return <div className="mx-auto max-w-xl p-6">{error ? <ErrorBox error={error} /> : <Loading />}</div>;
  async function pick(file?: File) { if (!file) return; if (!file.type.startsWith('image/')) return setSrv('Please choose an image file.'); if (file.size > 5_000_000) return setSrv('Photo must be under 5 MB.'); setSrv(''); try { setPhoto(await shrink(file)); } catch { setSrv('That image could not be read.'); } }
  async function submit(v: any) { setBusy(true); setSrv(''); try { setDone(await api.post('/public/reports', { ...v, reporterContact: v.reporterContact || undefined, photo: photo ?? undefined })); } catch (x) { const er = x as ApiError; setSrv(er.message); Object.entries(er.fields ?? {}).forEach(([k, m]) => setError(k as any, { message: m })); } finally { setBusy(false); } }
  if (done) return <div className="mx-auto max-w-xl px-4 py-12 text-center"><CheckCircle2 className="mx-auto h-14 w-14 text-success" /><h1 className="mt-3">Thank you. Your report was sent.</h1><p className="mt-2 text-muted">It has gone to the market team for {done.facility}.</p><div className="card mx-auto mt-5 max-w-xs p-4"><p className="label">Tracking reference</p><p className="font-mono text-2xl font-bold text-forest">{done.tracking}</p></div><p className="mt-3 text-sm text-muted">Keep this reference to check progress at any time.</p><div className="mt-5 flex justify-center gap-2"><Link to={`/track/${done.tracking}`} className="btn-green">Track this report</Link><button className="btn-ghost" onClick={() => nav('/')}>Done</button></div></div>;
  return <div className="mx-auto max-w-xl px-4 py-8"><Link to="/report" className="inline-flex items-center gap-1 text-sm text-muted hover:text-forest"><ArrowLeft className="h-4 w-4" />Other facilities</Link>
    <div className="card mt-4 border-l-4 border-l-terracotta p-4"><p className="label">You are reporting</p><p className="font-serif text-xl font-semibold text-forest">{fac.name}</p><p className="text-sm text-muted">{fac.typeLabel} · {fac.id} · {fac.market}</p></div>
    <form className="mt-5 space-y-4" onSubmit={handleSubmit(submit)} noValidate>{srv && <p role="alert" className="rounded-lg bg-[#F8E7E4] p-3 text-sm text-[#8A2F28]">{srv}</p>}
      <Field label="What is the problem? *" error={E('category')}><select className="input" {...register('category')}><option value="">Select an issue…</option>{Object.entries(LABELS.reportCategory).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></Field>
      <Field label="Describe it *" error={E('description')} hint="What did you see, and where exactly?"><textarea className="input min-h-[110px]" {...register('description')} /></Field>
      <div><span className="label">Photo (optional)</span>{photo ? <div className="flex items-center gap-3 rounded-lg border border-line p-2"><img src={photo.dataUrl} alt="Your photo" className="h-16 w-16 rounded object-cover" /><span className="flex-1 truncate text-sm">{photo.name}</span><button type="button" aria-label="Remove photo" onClick={() => setPhoto(null)}><X className="h-4 w-4" /></button></div> : <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-dashed border-line p-4 text-sm text-muted hover:border-forest"><Camera className="h-5 w-5" />Add a photograph<input className="sr-only" type="file" accept="image/*" capture="environment" onChange={(e) => pick(e.target.files?.[0])} /></label>}<p className="mt-1 text-xs text-muted">Please avoid photographing people.</p></div>
      <Field label="Contact (optional)" error={E('reporterContact')} hint="Only if you want an update. Not shown publicly."><input className="input" autoComplete="off" {...register('reporterContact')} /></Field>
      <button className="btn-primary w-full" disabled={busy}>{busy && <Spinner />}Send report</button></form></div>;
}
