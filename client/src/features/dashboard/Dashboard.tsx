import { Link } from 'react-router-dom';
import { ArrowRight, Plus, LayoutGrid, ClipboardList, FileBarChart, FileText } from 'lucide-react';
import { useGet } from '@/hooks/useApi';
import { useRange } from '@/store/range';
import { useAuth } from '@/store/auth';
import { Card, DemoTag, ErrorBox, Kpi, Loading, PageHeader, Status, Empty } from '@/components/ui';
import { Donut, MultiBars, TrendArea } from '@/components/charts';
import { fmtDate, fmtDateTime, inr } from '@/utils/format';
import { LABELS } from '@shared/types';

export default function Dashboard() {
  const { from, to } = useRange(); const { user } = useAuth(); const admin = user?.role === 'admin';
  const { data: d, error } = useGet<any>('/dashboard', { from, to });
  if (!d) return error ? <ErrorBox error={error} /> : <Loading />;
  const k = d.kpis; const ch = d.charts;
  return <>
    <PageHeader title="Market Overview" sub={<>{d.market.name}. Figures follow the date range above.</>} demo actions={<><Link to="/admin/vendors/new" className="btn-primary"><Plus className="h-4 w-4" />Add vendor</Link></>} />
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
      <Kpi label="Registered vendors" value={k.registeredVendors} sub="Approved and in review" to="/admin/vendors" />
      <Kpi label="Occupied stalls" value={<>{k.occupiedStalls}<span className="text-base text-muted"> / {k.totalStalls}</span></>} sub={`${k.occupancyPct}% occupancy`} to="/admin/stalls" />
      <Kpi label="Open maintenance reports" value={k.openReports} sub="Reported, assigned or in progress" to="/admin/reports?open=1" tone={k.openReports > 8 ? 'warn' : undefined} />
      {admin && <Kpi label="Authorised collections recorded" value={inr(k.authorisedCollections)} sub="Simulated receipts, excl. reversed" to="/admin/revenue" />}
      <Kpi label="Pending verification" value={k.pendingVerification} sub="Vendors awaiting checks" to="/admin/vendors?verification=pending" />
      <Kpi label="Facility resolution rate" value={`${k.resolutionRate}%`} sub="Resolved vs. still open" to="/admin/reports" />
    </div>
    <div className="mt-5 grid gap-5 lg:grid-cols-3">
      <Card title="Stall occupancy trend" action={<Link to="/admin/analytics" className="text-xs font-semibold text-terracotta-ink">Details</Link>} className="lg:col-span-2"><TrendArea data={ch.occupancyTrend} y="occupancy" unit="%" /></Card>
      <Card title="Vendor categories" action={<Link to="/admin/vendors" className="text-xs font-semibold text-terracotta-ink">View vendors</Link>}><Donut data={ch.vendorCategories.slice(0, 7)} /></Card>
      {admin && <Card title="Monthly authorised collection" className="lg:col-span-2" action={<Link to="/admin/revenue" className="text-xs font-semibold text-terracotta-ink">Revenue</Link>}><MultiBars data={ch.collectionTrend} keys={[{ key: 'recorded', name: 'Recorded' }, { key: 'confirmed', name: 'Confirmed (matched)', color: '#B96745' }]} money /></Card>}
      <Card title="Maintenance status" action={<Link to="/admin/maintenance" className="text-xs font-semibold text-terracotta-ink">Maintenance</Link>}><Donut data={ch.maintenanceStatus} /></Card>
      <Card title="Facility reporting trend" className={admin ? 'lg:col-span-3' : 'lg:col-span-2'} action={<Link to="/admin/reports" className="text-xs font-semibold text-terracotta-ink">All reports</Link>}><MultiBars data={ch.reportingTrend} keys={[{ key: 'reports', name: 'Reported' }, { key: 'resolved', name: 'Resolved', color: '#B96745' }]} h={200} /></Card>
    </div>
    <div className="mt-5 grid gap-5 lg:grid-cols-3">
      <Card title="Pending administrative actions">{d.pending.every((p: any) => !p.count) ? <Empty title="Nothing waiting" /> : <ul className="divide-y divide-line">{d.pending.map((p: any) => <li key={p.key}><Link to={p.link} className="flex items-center justify-between py-2.5 text-sm hover:text-terracotta-ink"><span>{p.label}</span><span className="flex items-center gap-2"><b className={p.count ? 'text-terracotta-ink' : 'text-muted'}>{p.count}</b><ArrowRight className="h-3.5 w-3.5" /></span></Link></li>)}</ul>}</Card>
      <Card title="Recent facility complaints" action={<Link to="/admin/reports" className="text-xs font-semibold text-terracotta-ink">View all</Link>}><ul className="divide-y divide-line">{d.recentReports.map((r: any) => <li key={r.id}><Link to={`/admin/reports/${r.id}`} className="block py-2.5 text-sm hover:bg-ivory/60"><div className="flex items-center justify-between gap-2"><b>{LABELS.reportCategory[r.category as keyof typeof LABELS.reportCategory]}</b><Status kind="report" value={r.status} /></div><p className="text-xs text-muted">{r.facilityName} · {r.tracking} · {fmtDate(r.createdAt)}</p></Link></li>)}</ul></Card>
      <Card title="Market service status"><ul className="space-y-3">{d.service.map((s: any) => <li key={s.type}><div className="mb-1 flex justify-between text-sm"><span>{s.label}</span><span className="text-muted">{s.operational}/{s.total} operational</span></div><div className="h-1.5 overflow-hidden rounded bg-line"><div className="h-full rounded bg-success" style={{ width: `${(s.operational / Math.max(s.total, 1)) * 100}%` }} /></div></li>)}</ul></Card>
      <Card title="Upcoming cultural events" action={<Link to="/admin/events" className="text-xs font-semibold text-terracotta-ink">Events</Link>}>{d.upcomingEvents.length ? <ul className="divide-y divide-line">{d.upcomingEvents.map((e: any) => <li key={e.id} className="py-2.5 text-sm"><b>{e.title}</b><p className="text-xs text-muted">{fmtDate(e.date)} · {e.location}</p></li>)}</ul> : <Empty title="No upcoming events" />}</Card>
      {admin && d.reconciliation && <Card title="Revenue reconciliation" action={<Link to="/admin/reconciliation" className="text-xs font-semibold text-terracotta-ink">Reconcile</Link>}><ul className="divide-y divide-line">{d.reconciliation.map((r: any) => <li key={r.status}><Link to={`/admin/reconciliation?status=${r.status}`} className="flex items-center justify-between py-2.5 text-sm hover:text-terracotta-ink"><Status kind="recon" value={r.status} /><span><b>{r.count}</b> <span className="text-muted">· {inr(r.amount)}</span></span></Link></li>)}</ul></Card>}
      <Card title="Quick actions"><div className="grid gap-2"><Link className="btn-ghost justify-start" to="/admin/vendors/new"><Plus className="h-4 w-4" />Register a vendor</Link><Link className="btn-ghost justify-start" to="/admin/stalls"><LayoutGrid className="h-4 w-4" />Open the stall plan</Link><Link className="btn-ghost justify-start" to="/admin/reports?status=reported"><ClipboardList className="h-4 w-4" />Triage new reports</Link>{admin && <Link className="btn-ghost justify-start" to="/admin/fees"><FileText className="h-4 w-4" />Review fee schedules</Link>}<Link className="btn-ghost justify-start" to="/admin/report-centre"><FileBarChart className="h-4 w-4" />Run a report</Link></div></Card>
      <Card title="Recent activity" className="lg:col-span-3" action={admin ? <Link to="/admin/audit" className="text-xs font-semibold text-terracotta-ink">Audit log</Link> : undefined}><ul className="grid gap-x-8 md:grid-cols-2">{d.recentActivity.map((a: any) => <li key={a.id} className="flex items-baseline justify-between gap-3 border-b border-line py-2 text-sm"><span><b>{a.action}</b> <span className="text-muted">· {a.userName}</span></span><span className="whitespace-nowrap text-xs text-muted">{fmtDateTime(a.at)}</span></li>)}</ul></Card>
    </div><p className="mt-4 text-xs text-muted"><DemoTag /> Seeded figures (for example 128 vendors and 87% occupancy) are fictional demonstration values, not real market measurements.</p></>;
}
