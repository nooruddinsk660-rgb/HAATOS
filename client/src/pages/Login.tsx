import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { LogIn, ShieldCheck, UserCog, Store, Info } from 'lucide-react';
import { useAuth, homeFor } from '@/store/auth';
import { useGet } from '@/hooks/useApi';
import { Logo } from '@/components/Logo';
import { Field, Spinner } from '@/components/ui';
import type { ApiError } from '@/services/api';

const ICON: Record<string, any> = { admin: ShieldCheck, supervisor: UserCog, vendor: Store };
export default function Login() {
  const { login } = useAuth(); const nav = useNavigate(); const { data: accounts = [] } = useGet<any[]>('/auth/demo-accounts');
  const [email, setEmail] = useState(''); const [pw, setPw] = useState(''); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  async function go(e?: React.FormEvent, em = email, p = pw) { e?.preventDefault(); setBusy(true); setErr(''); try { const u = await login(em, p); nav(homeFor(u.role)); } catch (x) { setErr((x as ApiError).message); } finally { setBusy(false); } }
  return <div className="flex min-h-screen items-center justify-center bg-ivory p-4"><div className="grid w-full max-w-4xl overflow-hidden rounded-2xl border border-line bg-white shadow-card md:grid-cols-2">
    <div className="flex flex-col justify-between bg-deep p-8 text-ivory"><Logo light /><div><h1 className="!text-ivory">Traditional Markets.<br />Smarter Management.<br />Stronger Communities.</h1><p className="mt-4 text-sm text-ivory/75">One workspace for market administrators, field supervisors and vendors — with an open public site for shoppers and visitors.</p></div><Link to="/" className="text-sm text-mustard underline-offset-4 hover:underline">← Continue to the public site</Link></div>
    <div className="p-8"><h2>Sign in</h2><form onSubmit={go} className="mt-5 space-y-4" noValidate><Field label="Email"><input className="input" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} /></Field><Field label="Password"><input className="input" type="password" autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} /></Field>
      {err && <p role="alert" className="text-sm text-danger-ink">{err}</p>}<button className="btn-primary w-full" disabled={busy || !email || !pw}>{busy ? <Spinner /> : <LogIn className="h-4 w-4" />}Sign in</button></form>
      {accounts.length > 0 && <div className="mt-6 border-t border-line pt-5"><p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted"><Info className="h-3.5 w-3.5" />Demonstration accounts</p><div className="grid gap-2">{accounts.filter((a) => ['admin@haatos.demo', 'supervisor@haatos.demo', 'vendor1@haatos.demo'].includes(a.email)).map((a) => { const I = ICON[a.role]; return <button key={a.email} type="button" onClick={() => { setEmail(a.email); setPw('Haatos@Demo1'); go(undefined, a.email, 'Haatos@Demo1'); }} className="flex items-center gap-3 rounded-lg border border-line px-3 py-2 text-left text-sm hover:bg-ivory"><I className="h-4 w-4 text-forest" /><span className="flex-1"><b className="block capitalize">{a.role}</b><span className="text-xs text-muted">{a.email}</span></span></button>; })}</div><p className="mt-2 text-xs text-muted">Demo password: <code>Haatos@Demo1</code>. Real deployments must set their own credentials.</p></div>}</div></div></div>;
}
