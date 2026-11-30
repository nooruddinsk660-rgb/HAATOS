import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { useGet, useAct } from '@/hooks/useApi';
import { useAuth } from '@/store/auth';
import { Card, Empty, FormModal, Loading, PageHeader } from '@/components/ui';
import { fmtDate } from '@/utils/format';

export default function Events() {
  const { user } = useAuth(); const admin = user?.role === 'admin'; const { run } = useAct(); const { data: ev } = useGet<any[]>('/public/events'); const { data: nt } = useGet<any[]>('/public/notices'); const [dlg, setDlg] = useState<null | 'event' | 'notice'>(null);
  if (!ev || !nt) return <Loading />;
  return <><PageHeader title="Events and notices" sub="What visitors see on the public site." demo />
    <div className="grid gap-5 lg:grid-cols-2"><Card title="Events" action={admin && <button className="btn-ghost !py-1 text-xs" onClick={() => setDlg('event')}><Plus className="h-3.5 w-3.5" />Add</button>}>{ev.length === 0 ? <Empty title="No events" /> : <ul className="divide-y divide-line">{[...ev].sort((a, b) => a.date.localeCompare(b.date)).map((e) => <li key={e.id} className="flex items-start justify-between gap-3 py-3 text-sm"><div><b>{e.title}</b><p className="text-xs text-muted">{fmtDate(e.date)} · {e.location}</p><p className="mt-1">{e.description}</p></div>{admin && <button aria-label={`Remove ${e.title}`} onClick={() => run('del', `/events/${e.id}`, undefined, 'Event removed')}><Trash2 className="h-4 w-4 text-muted hover:text-danger-ink" /></button>}</li>)}</ul>}</Card>
      <Card title="Public notices" action={admin && <button className="btn-ghost !py-1 text-xs" onClick={() => setDlg('notice')}><Plus className="h-3.5 w-3.5" />Publish</button>}>{nt.length === 0 ? <Empty title="No notices" /> : <ul className="divide-y divide-line">{nt.map((n) => <li key={n.id} className="flex items-start justify-between gap-3 py-3 text-sm"><div><b>{n.title}</b><p className="text-xs text-muted">{fmtDate(n.date)}</p><p className="mt-1">{n.body}</p></div>{admin && <button aria-label={`Remove ${n.title}`} onClick={() => run('del', `/notices/${n.id}`, undefined, 'Notice removed')}><Trash2 className="h-4 w-4 text-muted hover:text-danger-ink" /></button>}</li>)}</ul>}</Card></div>
    <FormModal open={dlg === 'event'} onClose={() => setDlg(null)} title="Add event" fields={[{ name: 'title', label: 'Title', required: true }, { name: 'date', label: 'Date', type: 'date', required: true }, { name: 'location', label: 'Location', required: true }, { name: 'description', label: 'Description', type: 'textarea' }]} onSubmit={(b) => run('post', '/events', b, 'Event added')} />
    <FormModal open={dlg === 'notice'} onClose={() => setDlg(null)} title="Publish notice" fields={[{ name: 'title', label: 'Title', required: true }, { name: 'body', label: 'Message', type: 'textarea', required: true }]} onSubmit={(b) => run('post', '/notices', b, 'Notice published')} /></>;
}
