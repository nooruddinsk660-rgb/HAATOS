import { Link } from 'react-router-dom';
import { MapPin, Clock } from 'lucide-react';
import { cx } from '@/utils/format';

export const CAT_COLOR: Record<string, string> = { Vegetables: '#2F5C4D', Fruits: '#BD8C38', Groceries: '#8A6A2E', 'Clothing and Handloom': '#B96745', 'Food and Snacks': '#D2AD65', Handicrafts: '#44785B', 'Terracotta and Pottery': '#A5573A', 'Fish and Meat': '#3B6F8F', Flowers: '#C27A8A', 'Household Goods': '#777A72' };
export const Avatar = ({ name, cat, size = 44 }: { name: string; cat: string; size?: number }) => <span className="flex shrink-0 items-center justify-center rounded-xl font-serif font-bold text-white" style={{ width: size, height: size, background: CAT_COLOR[cat] ?? '#24483B', fontSize: size * 0.42 }}>{name.trim()[0]}</span>;
export function VendorCard({ v }: { v: any }) {
  return <Link to={`/discover/vendors/${v.id}`} className="card group block p-4 transition-shadow hover:shadow-md"><div className="flex gap-3"><Avatar name={v.business} cat={v.category} /><div className="min-w-0"><h3 className="truncate !text-[1rem] group-hover:text-terracotta-ink">{v.business}</h3><p className="text-xs text-muted">{v.category}</p></div></div>
    <p className="mt-3 line-clamp-1 text-sm text-charcoal/80">{v.products.slice(0, 4).join(' · ')}</p>
    <div className="mt-3 flex items-center justify-between text-xs text-muted"><span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />Stall {v.stallId ?? '—'}</span><span className={cx('inline-flex items-center gap-1 font-semibold', v.stallStatus === 'occupied' ? 'text-success' : 'text-warning-ink')}><Clock className="h-3.5 w-3.5" />{v.stallStatus === 'occupied' ? 'Open' : 'Unavailable'}</span></div></Link>;
}
export const Section = ({ title, sub, action, children }: { title: string; sub?: string; action?: React.ReactNode; children: React.ReactNode }) => <section className="mx-auto mt-14 max-w-6xl px-4"><div className="mb-5 flex flex-wrap items-end justify-between gap-2"><div><h2>{title}</h2>{sub && <p className="mt-1 text-sm text-muted">{sub}</p>}</div>{action}</div>{children}</section>;
export const CultureArt = ({ category, className }: { category: string; className?: string }) => {
  const c = ({ Patachitra: ['#B96745', '#F3E4C6'], Dokra: ['#24483B', '#C79B4B'], Terracotta: ['#A5573A', '#F0D3BD'], Handloom: ['#2F5C4D', '#D2AD65'], 'Bamboo crafts': ['#44785B', '#EAD9A6'], 'Traditional food': ['#BD8C38', '#F6E7C4'], 'Cultural performances': ['#19382F', '#D2AD65'], 'Artisan workshops': ['#8A6A2E', '#F5F0E6'], 'Local guided experiences': ['#3B6F8F', '#F5F0E6'] } as Record<string, string[]>)[category] ?? ['#24483B', '#F5F0E6'];
  return <svg viewBox="0 0 160 100" className={cx('w-full', className)} role="img" aria-label={`${category} illustration`} preserveAspectRatio="xMidYMid slice"><rect width="160" height="100" fill={c[0]} />
    <g fill="none" stroke={c[1]} strokeWidth="2.5" opacity=".9">{[0, 1, 2, 3, 4].map((i) => <circle key={i} cx="80" cy="50" r={10 + i * 12} opacity={1 - i * 0.17} />)}</g><g fill={c[1]}>{[0, 45, 90, 135, 180, 225, 270, 315].map((a) => <circle key={a} cx={80 + 34 * Math.cos((a * Math.PI) / 180)} cy={50 + 34 * Math.sin((a * Math.PI) / 180)} r="3" />)}</g></svg>;
};
