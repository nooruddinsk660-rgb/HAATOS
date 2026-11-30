import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { LayoutDashboard, Users, LayoutGrid, BookOpen, Wrench, Bell, ClipboardList, IndianRupee, FileText, Receipt, Scale, Landmark, Palette, Contact, CalendarDays, BarChart3, FileBarChart, ShieldCheck, ScrollText, Settings, Menu, X, ChevronsLeft, ChevronsRight, LogOut, Globe, MessageSquare, Droplets, ChevronDown } from 'lucide-react';
import type { Role } from '@shared/types';
import { useAuth } from '@/store/auth';
import { PRESETS, RangeProvider, useRange } from '@/store/range';
import { useGet } from '@/hooks/useApi';
import { Logo } from '@/components/Logo';
import { cx, fmtDateTime } from '@/utils/format';

type Item = { to: string; label: string; icon: any; roles: Role[]; end?: boolean };
const GROUPS: { title?: string; items: Item[] }[] = [
  { items: [{ to: '/admin', label: 'Overview', icon: LayoutDashboard, roles: ['admin', 'supervisor'], end: true }] },
  { title: 'Market Operations', items: [{ to: '/admin/vendors', label: 'Vendors', icon: Users, roles: ['admin', 'supervisor'] }, { to: '/admin/stalls', label: 'Stalls and Allocation', icon: LayoutGrid, roles: ['admin', 'supervisor'] }, { to: '/admin/directory', label: 'Market Directory', icon: BookOpen, roles: ['admin', 'supervisor'] }, { to: '/admin/grievances', label: 'Vendor Grievances', icon: MessageSquare, roles: ['admin', 'supervisor'] }] },
  { title: 'Public Services', items: [{ to: '/admin/facilities', label: 'Facilities', icon: Droplets, roles: ['admin', 'supervisor'] }, { to: '/admin/reports', label: 'Reported Issues', icon: ClipboardList, roles: ['admin', 'supervisor'] }, { to: '/admin/maintenance', label: 'Maintenance', icon: Wrench, roles: ['admin', 'supervisor'] }] },
  { title: 'Financial Management', items: [{ to: '/admin/revenue', label: 'Revenue Overview', icon: IndianRupee, roles: ['admin'] }, { to: '/admin/fees', label: 'Fee Schedules', icon: FileText, roles: ['admin'] }, { to: '/admin/receipts', label: 'Receipt Records', icon: Receipt, roles: ['admin'] }, { to: '/admin/reconciliation', label: 'Reconciliation', icon: Scale, roles: ['admin'] }, { to: '/admin/ledger', label: 'Maintenance Ledger', icon: Landmark, roles: ['admin'] }] },
  { title: 'Tourism and Culture', items: [{ to: '/admin/culture', label: 'Cultural Experiences', icon: Palette, roles: ['admin', 'supervisor'] }, { to: '/admin/artisans', label: 'Artisan Directory', icon: Contact, roles: ['admin', 'supervisor'] }, { to: '/admin/events', label: 'Events and Notices', icon: CalendarDays, roles: ['admin', 'supervisor'] }] },
  { title: 'Insights', items: [{ to: '/admin/analytics', label: 'Analytics', icon: BarChart3, roles: ['admin', 'supervisor'] }, { to: '/admin/report-centre', label: 'Reports', icon: FileBarChart, roles: ['admin', 'supervisor'] }] },
  { title: 'System', items: [{ to: '/admin/users', label: 'Users and Roles', icon: ShieldCheck, roles: ['admin'] }, { to: '/admin/audit', label: 'Audit Logs', icon: ScrollText, roles: ['admin'] }, { to: '/admin/settings', label: 'Settings', icon: Settings, roles: ['admin'] }] },
];

function useOutside(cb: () => void) { const r = useRef<HTMLDivElement>(null); useEffect(() => { const h = (e: MouseEvent) => r.current && !r.current.contains(e.target as Node) && cb(); document.addEventListener('mousedown', h); return () => document.removeEventListener('mousedown', h); }, [cb]); return r; }

function Shell() {
  const { user, logout } = useAuth(); const nav = useNavigate(); const loc = useLocation(); const { preset, setPreset } = useRange();
  const [collapsed, setCollapsed] = useState(false); const [drawer, setDrawer] = useState(false); const [bell, setBell] = useState(false); const [menu, setMenu] = useState(false);
  const bellRef = useOutside(() => setBell(false)); const menuRef = useOutside(() => setMenu(false));
  useEffect(() => setDrawer(false), [loc.pathname]);
  const { data: notes = [] } = useGet<any[]>('/notifications'); const { data: market } = useGet<any>('/market');
  const hour = new Date().getHours(); const greet = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const role = user!.role; const roleName = role === 'admin' ? 'Administrator' : 'Supervisor';
  const sidebar = (compact: boolean) => <nav aria-label="Main" className="flex-1 overflow-y-auto px-3 pb-4">{GROUPS.map((g, gi) => { const items = g.items.filter((i) => i.roles.includes(role)); if (!items.length) return null;
    return <div key={gi} className="mt-4 first:mt-2">{g.title && !compact && <p className="mb-1 px-3 text-[11px] font-semibold uppercase tracking-wider text-ivory/70">{g.title}</p>}{g.title && compact && <div className="mx-3 my-2 border-t border-ivory/10" />}
      {items.map((i) => <NavLink key={i.to} to={i.to} end={i.end} title={compact ? i.label : undefined} className={({ isActive }) => cx('flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors', isActive ? 'bg-forest text-white shadow-[inset_3px_0_0_#D2AD65]' : 'text-ivory/80 hover:bg-forest/60 hover:text-white', compact && 'justify-center px-0')}><i.icon className="h-[18px] w-[18px] shrink-0" />{!compact && <span className="truncate">{i.label}</span>}</NavLink>)}</div>; })}</nav>;
  return <div className="min-h-screen bg-ivory">
    <aside className={cx('no-print fixed inset-y-0 left-0 z-30 hidden flex-col bg-deep transition-[width] lg:flex', collapsed ? 'w-[68px]' : 'w-64')}>
      <div className={cx('flex h-16 items-center border-b border-ivory/10', collapsed ? 'justify-center' : 'px-5')}>{collapsed ? <Logo light small /> : <Logo light />}</div>{sidebar(collapsed)}
      <button onClick={() => setCollapsed(!collapsed)} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} className="m-3 flex items-center justify-center gap-2 rounded-lg py-2 text-xs text-ivory/60 hover:bg-forest/50 hover:text-white">{collapsed ? <ChevronsRight className="h-4 w-4" /> : <><ChevronsLeft className="h-4 w-4" />Collapse</>}</button></aside>
    {drawer && <div className="no-print fixed inset-0 z-40 lg:hidden" onMouseDown={(e) => e.target === e.currentTarget && setDrawer(false)}><div className="absolute inset-0 bg-charcoal/40" /><aside className="absolute inset-y-0 left-0 flex w-72 flex-col bg-deep"><div className="flex h-16 items-center justify-between px-5"><Logo light /><button aria-label="Close menu" onClick={() => setDrawer(false)} className="text-ivory"><X /></button></div>{sidebar(false)}</aside></div>}
    <div className={cx('transition-[padding]', collapsed ? 'lg:pl-[68px]' : 'lg:pl-64')}>
      <header className="no-print sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-line bg-white/95 px-4 backdrop-blur lg:px-8">
        <button className="rounded p-2 hover:bg-ivory lg:hidden" aria-label="Open menu" onClick={() => setDrawer(true)}><Menu /></button>
        <select className="input hidden w-auto max-w-[260px] truncate py-1.5 sm:block" aria-label="Market" value="m1" onChange={() => {}}><option value="m1">{market?.name ?? 'Market'}</option></select>
        <select className="input w-auto py-1.5" aria-label="Date range" value={preset} onChange={(e) => setPreset(e.target.value)}>{PRESETS.map((p) => <option key={p.k} value={p.k}>{p.label}</option>)}</select>
        <div className="ml-auto flex items-center gap-1">
          <Link to="/" className="btn-ghost hidden !py-1.5 md:inline-flex"><Globe className="h-4 w-4" />Public site</Link>
          <div ref={bellRef} className="relative"><button className="relative rounded-lg p-2 hover:bg-ivory" aria-label="Notifications" aria-expanded={bell} onClick={() => setBell(!bell)}><Bell className="h-5 w-5" />{notes.length > 0 && <span className="absolute right-1 top-1 h-2.5 w-2.5 rounded-full border-2 border-white bg-terracotta" />}</button>
            {bell && <div className="card absolute right-0 mt-2 w-80 overflow-hidden shadow-lg"><p className="border-b border-line px-4 py-2.5 text-sm font-semibold">Notifications</p>{notes.length === 0 ? <p className="p-4 text-sm text-muted">You are all caught up.</p> : <ul className="max-h-80 divide-y divide-line overflow-y-auto">{notes.map((n: any) => <li key={n.id}><Link to={n.link} onClick={() => setBell(false)} className="block px-4 py-3 text-sm hover:bg-ivory"><span className="block">{n.text}</span><span className="text-xs text-muted">{fmtDateTime(n.at)}</span></Link></li>)}</ul>}</div>}</div>
          <div ref={menuRef} className="relative"><button onClick={() => setMenu(!menu)} aria-expanded={menu} className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-ivory"><span className="flex h-8 w-8 items-center justify-center rounded-full bg-forest text-sm font-bold text-white">{user!.name[0]}</span><span className="hidden text-left text-sm leading-tight md:block"><span className="block font-semibold">{roleName}</span><span className="block text-xs text-muted">{user!.email}</span></span><ChevronDown className="hidden h-4 w-4 md:block" /></button>
            {menu && <div className="card absolute right-0 mt-2 w-56 p-1 shadow-lg"><p className="px-3 py-2 text-xs text-muted">Signed in as {user!.name}</p><button className="flex w-full items-center gap-2 rounded px-3 py-2 text-sm hover:bg-ivory" onClick={() => { logout(); nav('/login'); }}><LogOut className="h-4 w-4" />Sign out</button></div>}</div></div></header>
      <main className="mx-auto max-w-[1400px] px-4 py-6 lg:px-8"><div className="mb-5 flex flex-wrap items-center gap-2 no-print">{loc.pathname === '/admin' && <p className="mr-2 font-serif text-lg text-forest">{greet}, {roleName}</p>}</div><Outlet /></main></div></div>;
}
export const AdminLayout = () => <RangeProvider><Shell /></RangeProvider>;
