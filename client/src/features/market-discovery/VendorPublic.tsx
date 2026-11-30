import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, MapPin, Clock, Phone } from 'lucide-react';
import { useGet } from '@/hooks/useApi';
import { ErrorBox, Loading, Status } from '@/components/ui';
import { Avatar } from './shared';

export default function VendorPublic() {
  const { id } = useParams(); const { data: v, error } = useGet<any>(`/public/vendors/${id}`);
  if (!v) return <div className="mx-auto max-w-3xl p-6">{error ? <ErrorBox error={error} /> : <Loading />}</div>;
  return <div className="mx-auto max-w-3xl px-4 py-8"><Link to="/discover" className="inline-flex items-center gap-1 text-sm text-muted hover:text-forest"><ArrowLeft className="h-4 w-4" />All vendors</Link>
    <div className="card mt-4 p-6"><div className="flex items-start gap-4"><Avatar name={v.business} cat={v.category} size={64} /><div><h1>{v.business}</h1><p className="text-muted">{v.category}</p></div></div>
      <p className="mt-4">{v.description}</p>
      <dl className="mt-5 grid gap-4 text-sm sm:grid-cols-2"><div><dt className="label">Products</dt><dd>{v.products.join(', ')}</dd></div><div><dt className="label">Operating schedule</dt><dd className="flex items-center gap-1.5"><Clock className="h-4 w-4 text-muted" />{v.schedule}</dd></div><div><dt className="label">Market stall</dt><dd className="flex items-center gap-1.5"><MapPin className="h-4 w-4 text-muted" />Stall {v.stallId} (Block {v.block}) {v.stallStatus && <Status kind="stall" value={v.stallStatus} />}</dd></div>
        <div><dt className="label">Contact</dt><dd className="flex items-center gap-1.5">{v.contact ? <><Phone className="h-4 w-4 text-muted" />{v.contact}</> : <span className="text-muted">Visit the stall. The vendor has not shared contact details.</span>}</dd></div></dl>
      <Link to={`/market-map?stall=${v.stallId}`} className="btn-primary mt-6"><MapPin className="h-4 w-4" />View stall location</Link></div>
    {v.provider && <div className="card mt-5 p-6"><h2>Cultural background</h2><p className="mt-1 text-sm text-muted">{v.provider.craft} · shared with the artisan’s consent</p>{v.provider.story ? <div className="mt-3 space-y-2 text-sm"><p>{v.provider.story.story}</p><p><b>About the craft:</b> {v.provider.story.history}</p></div> : <p className="mt-3 text-sm text-muted">This artisan has not published a profile yet.</p>}{v.experiences.length > 0 && <div className="mt-4 flex flex-wrap gap-2">{v.experiences.map((e: any) => <Link key={e.id} to={`/culture/${e.id}`} className="btn-ghost">{e.name}</Link>)}</div>}</div>}</div>;
}
