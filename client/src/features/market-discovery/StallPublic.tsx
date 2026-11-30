import { Link, useParams } from 'react-router-dom';
import { useGet } from '@/hooks/useApi';
import { ErrorBox, Loading, Status } from '@/components/ui';
import { VendorCard } from './shared';

export default function StallPublic() {
  const { id } = useParams(); const { data: s, error } = useGet<any>(`/public/stalls/${id}`);
  if (!s) return <div className="mx-auto max-w-xl p-6">{error ? <ErrorBox error={error} /> : <Loading />}</div>;
  return <div className="mx-auto max-w-xl px-4 py-8"><h1>Stall {s.id}</h1><p className="mt-2"><Status kind="stall" value={s.status} /></p>{s.vendor ? <div className="mt-5"><VendorCard v={s.vendor} /></div> : <p className="mt-4 text-muted">There is no public vendor listing for this stall.</p>}<Link to={`/market-map?stall=${s.id}`} className="btn-primary mt-5">Show on the market map</Link></div>;
}
