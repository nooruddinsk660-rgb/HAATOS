import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Clock, Users, Languages } from 'lucide-react';
import { CULTURE_CATEGORIES } from '@shared/types';
import { useGet } from '@/hooks/useApi';
import { Empty, Loading } from '@/components/ui';
import { CultureArt, Section } from './shared';
import { cx, fmtDate } from '@/utils/format';
import golden from '@/assets/golden.jpg';

export default function Culture() {
  const [cat, setCat] = useState(''); const { data: exps } = useGet<any[]>('/culture/experiences', { category: cat }); const { data: arts } = useGet<any[]>('/culture/providers');
  return <><div className="bg-deep text-ivory"><div className="mx-auto grid max-w-6xl items-center gap-6 px-4 py-12 md:grid-cols-2"><div><p className="text-xs font-semibold uppercase tracking-[.2em] text-mustard">Culture, commerce, community</p><h1 className="mt-2 !text-ivory">Meet the people behind the craft.</h1><p className="mt-3 text-ivory/80">Watch an artisan at work, try a craft, or taste the market. Every experience is hosted by a local artisan and confirmed by them.</p></div><img src={golden} alt="Illustrative evening market scene" className="aspect-video w-full rounded-2xl object-cover" /></div></div>
    <div className="mx-auto max-w-6xl px-4"><div className="-mt-5 flex flex-wrap gap-2 rounded-xl bg-white p-3 shadow-card ring-1 ring-line" role="group" aria-label="Categories">{['', ...CULTURE_CATEGORIES].map((c) => <button key={c} aria-pressed={cat === c} onClick={() => setCat(c)} className={cx('rounded-full px-3 py-1.5 text-sm font-medium', cat === c ? 'bg-forest text-white' : 'bg-ivory hover:bg-line')}>{c || 'All'}</button>)}</div></div>
    <Section title="Experiences" sub="Requests are reviewed by the host. A request is not a confirmed booking.">{!exps ? <Loading /> : exps.length === 0 ? <Empty title="No experiences in this category yet" /> : <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{exps.map((e) => <Link key={e.id} to={`/culture/${e.id}`} className="card overflow-hidden transition-shadow hover:shadow-md"><div className="aspect-[16/8]"><CultureArt category={e.category} className="h-full" /></div><div className="p-4"><p className="text-xs font-semibold uppercase tracking-wide text-terracotta-ink">{e.category}</p><h3 className="mt-1">{e.name}</h3><p className="mt-1 line-clamp-2 text-sm text-muted">{e.description}</p>
      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted"><span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5" />{e.durationMins} min</span><span className="inline-flex items-center gap-1"><Users className="h-3.5 w-3.5" />Up to {e.capacity}</span><span className="inline-flex items-center gap-1"><Languages className="h-3.5 w-3.5" />{e.languages.join(', ')}</span></div>
      <div className="mt-3 flex items-center justify-between text-sm"><b>{e.price ? `₹${e.price} per person` : 'Free or on request'}</b><span className="text-xs text-muted">{e.nextDate ? `Next: ${fmtDate(e.nextDate)}` : 'No dates'}</span></div></div></Link>)}</div>}</Section>
    <Section title="Artisan stories" sub="Shared in their own words, with their consent.">{!arts ? <Loading /> : <div className="grid gap-4 md:grid-cols-3">{arts.filter((a) => a.story).map((a) => <Link key={a.id} to={`/culture/artisans/${a.id}`} className="card p-5 hover:shadow-md"><p className="text-xs font-semibold uppercase tracking-wide text-terracotta-ink">{a.craft}</p><h3 className="mt-1">{a.name.replace(' (synthetic)', '')}</h3><p className="mt-2 line-clamp-3 text-sm text-muted">{a.story.story}</p></Link>)}</div>}</Section></>;
}
