import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, CheckCircle2, Clock, Languages, MapPin, Users, Info } from 'lucide-react';
import { bookingInput } from '@shared/schemas';
import { api, ApiError } from '@/services/api';
import { useGet } from '@/hooks/useApi';
import { ErrorBox, Field, Loading, Spinner } from '@/components/ui';
import { CultureArt } from './shared';
import { fmtDate } from '@/utils/format';

export default function ExperienceDetail() {
  const { id } = useParams(); const { data: e, error } = useGet<any>(`/culture/experiences/${id}`); const [done, setDone] = useState<any>(null); const [busy, setBusy] = useState(false); const [srv, setSrv] = useState('');
  const f = useForm<any>({ resolver: zodResolver(bookingInput) as any, defaultValues: { experienceId: id, visitorName: '', visitorContact: '', date: '', party: 1, note: '' } }); const { register, handleSubmit, setError, formState: { errors } } = f; const E = (k: string) => errors[k]?.message as string | undefined;
  if (!e) return <div className="mx-auto max-w-3xl p-6">{error ? <ErrorBox error={error} /> : <Loading />}</div>;
  async function submit(v: any) { setBusy(true); setSrv(''); try { setDone(await api.post('/culture/bookings', v)); } catch (x) { const er = x as ApiError; setSrv(er.message); Object.entries(er.fields ?? {}).forEach(([k, m]) => setError(k as any, { message: m })); } finally { setBusy(false); } }
  return <div className="mx-auto max-w-5xl px-4 py-8"><Link to="/culture" className="inline-flex items-center gap-1 text-sm text-muted hover:text-forest"><ArrowLeft className="h-4 w-4" />All experiences</Link>
    <div className="mt-4 grid gap-6 lg:grid-cols-[1fr_380px]"><div><div className="overflow-hidden rounded-2xl"><CultureArt category={e.category} className="aspect-[16/7]" /></div><p className="mt-5 text-xs font-semibold uppercase tracking-wide text-terracotta-ink">{e.category}</p><h1 className="mt-1">{e.name}</h1><p className="mt-3 text-[1.02rem]">{e.description}</p>
      <dl className="mt-5 grid gap-3 text-sm sm:grid-cols-2"><div className="card flex gap-3 p-3"><Clock className="h-5 w-5 text-forest" /><div><dt className="label">Duration</dt><dd>{e.durationMins} minutes</dd></div></div><div className="card flex gap-3 p-3"><MapPin className="h-5 w-5 text-forest" /><div><dt className="label">Where</dt><dd>{e.location}</dd></div></div><div className="card flex gap-3 p-3"><Users className="h-5 w-5 text-forest" /><div><dt className="label">Group size</dt><dd>Up to {e.capacity} people</dd></div></div><div className="card flex gap-3 p-3"><Languages className="h-5 w-5 text-forest" /><div><dt className="label">Languages</dt><dd>{e.languages.join(', ')}</dd></div></div></dl>
      <div className="card mt-5 p-5"><h2>Your host</h2><p className="mt-1 font-semibold">{e.provider?.name?.replace(' (synthetic)', '')}</p><p className="text-sm text-muted">{e.provider?.craft}</p>{e.provider?.story ? <p className="mt-2 text-sm">{e.provider.story.story}</p> : <p className="mt-2 text-sm text-muted">The host has not published a profile.</p>}{e.provider?.story && <Link to={`/culture/artisans/${e.provider.id}`} className="mt-2 inline-block text-sm font-semibold text-terracotta-ink">Read their story</Link>}</div>
      <div className="mt-5 flex gap-3 rounded-xl bg-[#F4E6C3]/60 p-4 text-sm"><Info className="h-5 w-5 shrink-0 text-warning" /><div><b>Good to know:</b> {e.requirements || 'No special requirements.'}</div></div></div>
    <aside><div className="card sticky top-24 p-5">{done ? <div className="text-center"><CheckCircle2 className="mx-auto h-10 w-10 text-success" /><h2 className="mt-2">Request received</h2><p className="mt-2 text-sm text-muted">{done.message}</p><p className="mt-3 font-mono text-lg font-semibold">{done.id}</p><p className="text-sm">{fmtDate(done.date)}</p><Link to={`/booking/${done.id}`} className="btn-green mt-4 w-full">Check request status</Link></div> : <>
      <p className="font-serif text-2xl font-semibold text-forest">{e.price ? `₹${e.price}` : 'Free or on request'}</p><p className="text-xs text-muted">{e.price ? 'per person, as set by the host. Payment is arranged with the host; HAATOS does not take payments.' : 'No price has been set by the host.'}</p>
      <form className="mt-4 space-y-3" onSubmit={handleSubmit(submit)} noValidate>{srv && <p role="alert" className="rounded-lg bg-[#F8E7E4] p-2 text-sm text-[#8A2F28]">{srv}</p>}
        <Field label="Date" error={E('date')}><select className="input" {...register('date')}><option value="">Choose a date</option>{e.dates.map((d: any) => <option key={d.date} value={d.date} disabled={d.seatsLeft < 1}>{fmtDate(d.date)} — {d.seatsLeft > 0 ? `${d.seatsLeft} places left` : 'full'}</option>)}</select></Field>
        <Field label="Number of people" error={E('party')}><input className="input" type="number" min={1} max={20} {...register('party')} /></Field><Field label="Your name" error={E('visitorName')}><input className="input" autoComplete="name" {...register('visitorName')} /></Field><Field label="Email or mobile number" error={E('visitorContact')} hint="Used only by the host to reply."><input className="input" autoComplete="off" {...register('visitorContact')} /></Field><Field label="Note for the host (optional)" error={E('note')}><textarea className="input" rows={2} {...register('note')} /></Field>
        <button className="btn-primary w-full" disabled={busy}>{busy && <Spinner />}Request this experience</button><p className="text-xs text-muted">Terms: your request is not confirmed until the host accepts it. Hosts may decline if a date is unavailable.</p></form></>}</div></aside></div></div>;
}
