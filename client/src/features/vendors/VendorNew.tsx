import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate } from 'react-router-dom';
import { CheckCircle2, Plus, Trash2, ArrowLeft, ArrowRight, Save } from 'lucide-react';
import { vendorInput, vendorStep1, vendorStep2, vendorStep3, vendorStep4 } from '@shared/schemas';
import { VENDOR_CATEGORIES } from '@shared/types';
import { api, ApiError } from '@/services/api';
import { useToast } from '@/store/toast';
import { Card, Field, PageHeader, Spinner, Stepper } from '@/components/ui';
import { useQueryClient } from '@tanstack/react-query';

const STEPS = ['Basic details', 'Business details', 'Preferred zone', 'Documents', 'Review and submit'];
const SCHEMAS = [vendorStep1, vendorStep2, vendorStep3, vendorStep4];
const FIELDS: string[][] = [['name', 'contact'], ['business', 'category', 'products', 'description', 'schedule'], ['preferredZone', 'listPublic'], ['docs']];

export default function VendorNew() {
  const [step, setStep] = useState(0); const [done, setDone] = useState<any>(null); const [serverErr, setServerErr] = useState(''); const [busy, setBusy] = useState(false);
  const toast = useToast(); const nav = useNavigate(); const qc = useQueryClient();
  const f = useForm<any>({ resolver: zodResolver(vendorInput) as any, mode: 'onTouched', defaultValues: { name: '', contact: '', business: '', category: '', products: '', description: '', schedule: 'Daily, 7:00 am – 8:00 pm', preferredZone: 'any', listPublic: true, docs: [] } });
  const { register, formState: { errors }, getValues, setValue, watch, setError } = f; const docs: { name: string; type: string }[] = watch('docs') ?? []; const [docName, setDocName] = useState('');
  const E = (k: string) => (errors[k]?.message as string | undefined);
  async function next() {
    // validate only the current step with its own schema, so the user is never blocked by fields on later steps
    if (step < 4) { const r = SCHEMAS[step]!.safeParse(getValues()); if (!r.success) { r.error.issues.forEach((i) => setError(String(i.path[0]) as any, { message: i.message })); return; } f.clearErrors(FIELDS[step]); setStep(step + 1); }
  }
  async function save(draft: boolean) {
    setServerErr(''); const v = getValues();
    if (draft && !v.name?.trim()) { setError('name', { message: 'Enter a name to save a draft' }); setStep(0); return; }
    if (!draft) { const r = vendorInput.safeParse(v); if (!r.success) { const i = r.error.issues[0]!; setError(String(i.path[0]) as any, { message: i.message }); setStep(Math.max(0, FIELDS.findIndex((fs) => fs.includes(String(i.path[0]))))); return; } }
    setBusy(true);
    try { const r = await api.post('/vendors', { ...v, saveDraft: draft }); await qc.invalidateQueries(); setDone({ ...r, draft }); toast(draft ? 'Draft saved' : 'Application submitted'); }
    catch (e) { const err = e as ApiError; setServerErr(err.message); if (err.fields) { Object.entries(err.fields).forEach(([k, m]) => setError(k as any, { message: m })); const idx = FIELDS.findIndex((fs) => Object.keys(err.fields!).some((k) => fs.includes(k))); if (idx >= 0) setStep(idx); } }
    finally { setBusy(false); }
  }
  if (done) return <Card className="mx-auto max-w-xl text-center"><CheckCircle2 className="mx-auto h-12 w-12 text-success" /><h2 className="mt-3">{done.draft ? 'Draft saved' : 'Application submitted'}</h2><p className="mt-2 text-sm text-muted"><b className="font-mono text-charcoal">{done.id}</b> — {done.name}.{done.draft ? ' You can finish this application later.' : ' It now appears in the verification queue. Approval and any stall allocation need an authorised administrator.'}</p>
    <div className="mt-5 flex justify-center gap-2"><Link to={`/admin/vendors/${done.id}`} className="btn-green">Open vendor profile</Link><button className="btn-ghost" onClick={() => { setDone(null); setStep(0); f.reset(); }}>Add another</button></div></Card>;
  const v = watch();
  return <><PageHeader title="Register a vendor" sub="Five short steps. Use synthetic demonstration details only." demo actions={<Link to="/admin/vendors" className="btn-ghost"><ArrowLeft className="h-4 w-4" />Back to vendors</Link>} />
    <Card className="mx-auto max-w-3xl"><Stepper steps={STEPS} current={step} />
      {serverErr && <p role="alert" className="mb-4 rounded-lg border border-danger/30 bg-[#F8E7E4] p-3 text-sm text-[#8A2F28]">{serverErr}</p>}
      <form onSubmit={(e) => e.preventDefault()} className="space-y-4" noValidate>
        {step === 0 && <div className="grid gap-4 sm:grid-cols-2"><Field label="Full name *" error={E('name')}><input className="input" autoComplete="off" {...register('name')} /></Field><Field label="Mobile number *" error={E('contact')} hint="Only a masked copy is stored."><input className="input" inputMode="numeric" maxLength={10} autoComplete="off" {...register('contact')} /></Field></div>}
        {step === 1 && <div className="grid gap-4 sm:grid-cols-2"><Field label="Business name *" error={E('business')}><input className="input" {...register('business')} /></Field><Field label="Trade category *" error={E('category')}><select className="input" {...register('category')}><option value="">Select…</option>{VENDOR_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></Field>
          <Field label="Products *" error={E('products')} hint="Comma separated, e.g. Potato, Tomato" className="sm:col-span-2"><input className="input" {...register('products')} /></Field><Field label="Description" error={E('description')} className="sm:col-span-2"><textarea className="input min-h-[80px]" {...register('description')} /></Field><Field label="Operating schedule" error={E('schedule')}><input className="input" {...register('schedule')} /></Field></div>}
        {step === 2 && <div className="space-y-4"><Field label="Preferred block or zone" hint="A preference only. Allocation is decided by an administrator."><select className="input max-w-xs" {...register('preferredZone')}><option value="any">No preference</option>{['A', 'B', 'C', 'D', 'E', 'F'].map((b) => <option key={b} value={b}>Block {b}</option>)}</select></Field>
          <label className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-1 h-4 w-4 accent-[#24483B]" {...register('listPublic')} /><span>Show this business in the public market directory once approved<span className="block text-xs text-muted">Personal phone numbers are never published by default.</span></span></label></div>}
        {step === 3 && <div><p className="mb-3 text-sm text-muted">Record the supporting documents received. Only the document name and type are kept in this demonstration; files are not uploaded or stored.</p>
          <div className="flex gap-2"><input className="input" placeholder="e.g. Trade licence (synthetic)" value={docName} onChange={(e) => setDocName(e.target.value)} /><button type="button" className="btn-ghost" disabled={docName.trim().length < 2} onClick={() => { setValue('docs', [...docs, { name: docName.trim(), type: 'metadata' }]); setDocName(''); }}><Plus className="h-4 w-4" />Add</button></div>
          <ul className="mt-3 divide-y divide-line rounded-lg border border-line">{docs.length === 0 && <li className="p-3 text-sm text-muted">No documents recorded yet. This step is optional.</li>}{docs.map((d, i) => <li key={i} className="flex items-center justify-between p-3 text-sm">{d.name}<button type="button" aria-label={`Remove ${d.name}`} onClick={() => setValue('docs', docs.filter((_, j) => j !== i))}><Trash2 className="h-4 w-4 text-muted hover:text-danger-ink" /></button></li>)}</ul></div>}
        {step === 4 && <dl className="divide-y divide-line rounded-lg border border-line text-sm">{[['Name', v.name], ['Mobile', v.contact ? v.contact.slice(0, 2) + '••••••' + v.contact.slice(-2) : ''], ['Business', v.business], ['Category', v.category], ['Products', v.products], ['Schedule', v.schedule], ['Preferred zone', v.preferredZone === 'any' ? 'No preference' : `Block ${v.preferredZone}`], ['Public listing', v.listPublic ? 'Yes' : 'No'], ['Documents', docs.map((d) => d.name).join(', ') || 'None']].map(([k, val]) => <div key={k} className="flex justify-between gap-4 px-4 py-2.5"><dt className="text-muted">{k}</dt><dd className="text-right font-medium">{val || '—'}</dd></div>)}</dl>}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4"><div className="flex gap-2">{step > 0 && <button type="button" className="btn-ghost" onClick={() => setStep(step - 1)}><ArrowLeft className="h-4 w-4" />Back</button>}<button type="button" className="btn-ghost" disabled={busy} onClick={() => save(true)}><Save className="h-4 w-4" />Save draft</button></div>
          {step < 4 ? <button type="button" className="btn-primary" onClick={next}>Continue<ArrowRight className="h-4 w-4" /></button> : <button type="button" className="btn-primary" disabled={busy} onClick={() => save(false)}>{busy && <Spinner />}Submit application</button>}</div></form></Card>
    <button className="sr-only" onClick={() => nav(-1)}>Back</button></>;
}
