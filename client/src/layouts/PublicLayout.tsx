import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Menu, X, Flag, LogIn, Languages } from 'lucide-react';
import { Logo } from '@/components/Logo';
import { useT, type Lang } from '@/i18n';
import { useAuth, homeFor } from '@/store/auth';
import { cx } from '@/utils/format';

export function PublicLayout() {
  const { t, lang, setLang } = useT(); const { user } = useAuth(); const [open, setOpen] = useState(false); const nav = useNavigate();
  const links = [['/', t('home')], ['/discover', t('discover')], ['/market-map', t('map')], ['/culture', t('culture')], ['/notices', t('notices')]] as const;
  return <div className="flex min-h-screen flex-col bg-ivory">
    <header className="no-print sticky top-0 z-30 border-b border-line bg-ivory/95 backdrop-blur"><div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4">
      <Link to="/" aria-label="HAATOS home"><Logo /></Link>
      <nav aria-label="Public" className="ml-6 hidden items-center gap-1 md:flex">{links.map(([to, l]) => <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => cx('rounded-lg px-3 py-1.5 text-sm font-medium', isActive ? 'bg-forest/10 text-forest' : 'text-charcoal/80 hover:text-forest')}>{l}</NavLink>)}</nav>
      <div className="ml-auto flex items-center gap-2">
        <label className="hidden items-center gap-1 text-sm sm:flex"><Languages className="h-4 w-4 text-muted" /><select aria-label="Language" className="rounded border-0 bg-transparent py-1 text-sm font-medium focus:ring-0" value={lang} onChange={(e) => setLang(e.target.value as Lang)}><option value="en">English</option><option value="bn">বাংলা</option><option value="hi">हिन्दी</option></select></label>
        <Link to="/report" className="btn-primary hidden !py-1.5 sm:inline-flex"><Flag className="h-4 w-4" />{t('report')}</Link>
        {user ? <button className="btn-ghost !py-1.5" onClick={() => nav(homeFor(user.role))}>Open workspace</button> : <Link to="/login" className="btn-ghost !py-1.5"><LogIn className="h-4 w-4" /><span className="hidden sm:inline">{t('signin')}</span></Link>}
        <button className="rounded p-2 md:hidden" aria-label="Menu" onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</button></div></div>
      {open && <nav className="border-t border-line bg-ivory px-4 py-2 md:hidden">{[...links, ['/report', t('report')], ['/track', t('track')]].map(([to, l]) => <NavLink key={to} to={to} end={to === '/'} onClick={() => setOpen(false)} className="block rounded px-3 py-2.5 text-sm font-medium">{l}</NavLink>)}</nav>}</header>
    <main className="flex-1"><Outlet /></main>
    <footer className="no-print mt-16 bg-deep text-ivory/80"><div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 md:grid-cols-3"><div><Logo light /><p className="mt-3 text-sm">Traditional Markets. Smarter Management. Stronger Communities.</p></div>
      <div className="text-sm"><p className="mb-2 font-semibold text-ivory">Quick links</p><ul className="space-y-1.5"><li><Link to="/report">{t('report')}</Link></li><li><Link to="/track">{t('track')}</Link></li><li><Link to="/culture">{t('culture')}</Link></li><li><Link to="/login">Staff and vendor sign-in</Link></li></ul></div>
      <p className="text-xs leading-relaxed text-ivory/70"><b className="text-ivory">Illustrative prototype.</b> All markets, vendors, receipts and records shown are synthetic demonstration data. HAATOS is a proposed system, not an official government service, and does not process real payments.</p></div></footer></div>;
}
