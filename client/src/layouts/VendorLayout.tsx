import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Home, Receipt, Store, Palette, LifeBuoy, LogOut } from 'lucide-react';
import { useAuth } from '@/store/auth';
import { Logo } from '@/components/Logo';
import { DemoTag } from '@/components/ui';
import { cx } from '@/utils/format';

const TABS = [['/vendor', 'Home', Home, true], ['/vendor/fees', 'Fees', Receipt, false], ['/vendor/listing', 'My listing', Store, false], ['/vendor/experiences', 'Experiences', Palette, false], ['/vendor/support', 'Support', LifeBuoy, false]] as const;
export function VendorLayout() {
  const { user, logout } = useAuth(); const nav = useNavigate();
  return <div className="min-h-screen bg-ivory pb-24 md:pb-8">
    <header className="no-print sticky top-0 z-20 border-b border-line bg-white/95 backdrop-blur"><div className="mx-auto flex h-14 max-w-3xl items-center gap-3 px-4"><Logo small /><DemoTag className="hidden sm:inline-flex" /><span className="ml-auto hidden text-sm text-muted sm:inline">{user?.name}</span>
      <button className="btn-ghost !px-2.5 !py-1.5" aria-label="Sign out" onClick={() => { logout(); nav('/login'); }}><LogOut className="h-4 w-4" /></button></div>
      <nav aria-label="Vendor sections" className="mx-auto hidden max-w-3xl gap-1 px-4 md:flex">{TABS.map(([to, l, , end]) => <NavLink key={to} to={to} end={end} className={({ isActive }) => cx('border-b-2 px-3 py-2 text-sm font-semibold', isActive ? 'border-terracotta text-forest' : 'border-transparent text-muted')}>{l}</NavLink>)}</nav></header>
    <main className="mx-auto max-w-3xl px-4 py-5"><Outlet /></main>
    <nav aria-label="Vendor tabs" className="no-print fixed inset-x-0 bottom-0 z-20 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] md:hidden"><ul className="grid grid-cols-5">{TABS.map(([to, l, Icon, end]) => <li key={to}><NavLink to={to} end={end} className={({ isActive }) => cx('flex flex-col items-center gap-0.5 py-2 text-[11px] font-semibold', isActive ? 'text-terracotta-ink' : 'text-muted')}><Icon className="h-5 w-5" />{l}</NavLink></li>)}</ul></nav></div>;
}
