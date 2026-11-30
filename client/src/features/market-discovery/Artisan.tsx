import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useGet } from '@/hooks/useApi';
import { ErrorBox, Loading } from '@/components/ui';
import { CultureArt } from './shared';

export default function Artisan() {
  const { id } = useParams(); const { data: a, error } = useGet<any>(`/culture/providers/${id}`);
  if (!a) return <div className="mx-auto max-w-3xl p-6">{error ? <ErrorBox error={error} /> : <Loading />}</div>;
  const s = a.story;
  return <div className="mx-auto max-w-3xl px-4 py-8"><Link to="/culture" className="inline-flex items-center gap-1 text-sm text-muted hover:text-forest"><ArrowLeft className="h-4 w-4" />Culture</Link>
    <div className="card mt-4 overflow-hidden"><CultureArt category={a.craft} className="aspect-[16/5]" /><div className="p-6"><p className="text-xs font-semibold uppercase tracking-wide text-terracotta-ink">{a.craft}</p><h1 className="mt-1">{a.name.replace(' (synthetic)', '')}</h1><p className="text-sm text-muted">Speaks {a.languages.join(', ')}</p>
      {s ? <dl className="mt-5 space-y-4 text-[0.98rem]"><div><dt className="label">In their words</dt><dd>{s.story}</dd></div><div><dt className="label">About the craft</dt><dd>{s.history}</dd></div><div><dt className="label">Materials</dt><dd>{s.materials}</dd></div><div><dt className="label">How it is made</dt><dd>{s.methods}</dd></div><div><dt className="label">Why it matters</dt><dd>{s.significance}</dd></div></dl> : <p className="mt-4 text-sm text-muted">This artisan has not published a profile.</p>}
      <p className="mt-5 text-xs text-muted">Cultural information is published only with the artisan’s consent. Photographs and audio appear only if they have approved them.</p>
      {a.experiences.length > 0 && <div className="mt-5 border-t border-line pt-4"><h2>Experiences</h2><ul className="mt-2 divide-y divide-line">{a.experiences.map((e: any) => <li key={e.id}><Link to={`/culture/${e.id}`} className="flex justify-between py-2.5 text-sm hover:text-terracotta-ink"><span>{e.name}</span><span className="text-muted">{e.durationMins} min · {e.price ? `₹${e.price}` : 'Free or on request'}</span></Link></li>)}</ul></div>}</div></div></div>;
}
