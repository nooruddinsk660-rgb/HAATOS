import { CalendarDays, Megaphone } from 'lucide-react';
import { useGet } from '@/hooks/useApi';
import { Loading } from '@/components/ui';
import { fmtDate } from '@/utils/format';

export function Notices() {
  const { data: n } = useGet<any[]>('/public/notices'); const { data: e } = useGet<any[]>('/public/events');
  if (!n || !e) return <Loading />;
  return <div className="mx-auto grid max-w-5xl gap-8 px-4 py-8 md:grid-cols-2"><section><h1 className="flex items-center gap-2"><Megaphone className="h-6 w-6" />Public notices</h1><ul className="mt-4 space-y-3">{n.map((x) => <li key={x.id} className="card p-4"><b>{x.title}</b><p className="text-xs text-muted">{fmtDate(x.date)}</p><p className="mt-1 text-sm">{x.body}</p></li>)}</ul></section>
    <section><h1 className="flex items-center gap-2"><CalendarDays className="h-6 w-6" />Events</h1><ul className="mt-4 space-y-3">{[...e].sort((a, b) => a.date.localeCompare(b.date)).map((x) => <li key={x.id} className="card p-4"><b>{x.title}</b><p className="text-xs text-muted">{fmtDate(x.date)} · {x.location}</p><p className="mt-1 text-sm">{x.description}</p></li>)}</ul></section></div>;
}
