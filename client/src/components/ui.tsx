import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { X, Loader2, ChevronLeft, ChevronRight, Inbox, ArrowUpDown, AlertCircle, Check } from 'lucide-react';
import { LABELS } from '@shared/types';
import { cx, humanize } from '@/utils/format';
import type { ApiError } from '@/services/api';

// ---------- badges ----------
type Tone = 'g' | 'm' | 't' | 'n' | 'r';
const TONE: Record<Tone, string> = { g: 'bg-[#DCE8E1] text-[#1B3A2F]', m: 'bg-[#F4E6C3] text-[#6B5316]', t: 'bg-[#F2D9CD] text-[#7C3A20]', n: 'bg-[#ECE9E1] text-[#4C504C]', r: 'bg-[#F3D6D2] text-[#8A2F28]' };
export const Badge = ({ tone = 'n', children, dot }: { tone?: Tone; children: ReactNode; dot?: boolean }) => <span className={cx('inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold', TONE[tone])}>{dot && <span className="h-1.5 w-1.5 rounded-full bg-current" />}{children}</span>;
const green = ['occupied', 'approved', 'verified', 'active', 'resolved', 'matched', 'accepted', 'completed', 'operational', 'closed', 'available', 'low'];
const amber = ['pending', 'reserved', 'renewal_due', 'needs_review', 'in_progress', 'assigned', 'submitted', 'under_review', 'pending_approval', 'needs_attention', 'in_review', 'medium', 'unmatched', 'open'];
const red = ['rejected', 'expired', 'out_of_service', 'reopened', 'reversed', 'high', 'declined'];
const terra = ['maintenance', 'reported'];
const labelMaps: Record<string, Record<string, string>> = { stall: LABELS.stall, report: LABELS.report, application: LABELS.application, verification: LABELS.verification, permit: LABELS.permit, booking: LABELS.booking, approval: LABELS.approval, recon: LABELS.recon,
  facility: { operational: 'Operational', needs_attention: 'Needs attention', out_of_service: 'Out of service' }, priority: { low: 'Low', medium: 'Medium', high: 'High' }, grievance: { open: 'Open', in_review: 'In review', closed: 'Closed' } };
export function Status({ kind, value }: { kind: keyof typeof labelMaps | string; value: string }) {
  const tone: Tone = green.includes(value) ? 'g' : amber.includes(value) ? 'm' : red.includes(value) ? 'r' : terra.includes(value) ? 't' : 'n';
  return <Badge tone={tone} dot>{labelMaps[kind]?.[value] ?? humanize(value)}</Badge>;
}
export const DemoTag = ({ className }: { className?: string }) => <span className={cx('inline-flex items-center rounded-full bg-mustard/25 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-[#6B5316]', className)}>Illustrative Demo Data</span>;

// ---------- layout bits ----------
export function PageHeader({ title, sub, actions, demo }: { title: string; sub?: ReactNode; actions?: ReactNode; demo?: boolean }) {
  return <div className="mb-6 flex flex-wrap items-end justify-between gap-3"><div><h1>{title}</h1>{sub && <p className="mt-1 max-w-2xl text-sm text-muted">{sub}</p>}{demo && <DemoTag className="mt-2" />}</div>{actions && <div className="no-print flex flex-wrap gap-2">{actions}</div>}</div>;
}
export const Card = ({ title, action, children, className, pad = true }: { title?: ReactNode; action?: ReactNode; children: ReactNode; className?: string; pad?: boolean }) =>
  <section className={cx('card', className)}>{(title || action) && <header className="flex items-center justify-between gap-3 border-b border-line px-5 py-3">{title && <h3 className="!text-[1rem]">{title}</h3>}{action}</header>}<div className={pad ? 'p-5' : ''}>{children}</div></section>;
export const Spinner = ({ className }: { className?: string }) => <Loader2 className={cx('h-4 w-4 animate-spin', className)} aria-label="Loading" />;
export const Loading = ({ label = 'Loading…' }: { label?: string }) => <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted"><Spinner />{label}</div>;
export const Empty = ({ title = 'Nothing to show', hint, action }: { title?: string; hint?: string; action?: ReactNode }) => <div className="flex flex-col items-center gap-2 py-14 text-center"><Inbox className="h-8 w-8 text-muted/60" /><p className="font-semibold">{title}</p>{hint && <p className="max-w-sm text-sm text-muted">{hint}</p>}{action}</div>;
export const ErrorBox = ({ error }: { error?: Error | null }) => error ? <div role="alert" className="flex items-start gap-2 rounded-lg border border-danger/30 bg-[#F8E7E4] p-3 text-sm text-[#8A2F28]"><AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />{error.message}</div> : null;
export function Kpi({ label, value, sub, to, tone }: { label: string; value: ReactNode; sub?: ReactNode; to?: string; tone?: 'warn' | 'ok' }) {
  const body = <div className="card h-full p-4 transition-colors hover:border-forest/40"><p className="text-xs font-semibold uppercase tracking-wide text-muted">{label}</p><p className={cx('mt-1 font-serif text-[1.7rem] font-semibold leading-tight', tone === 'warn' ? 'text-terracotta-ink' : 'text-forest')}>{value}</p>{sub && <p className="mt-0.5 text-xs text-muted">{sub}</p>}</div>;
  return to ? <Link to={to} className="block">{body}</Link> : body;
}
export function Tabs({ tabs, value, onChange }: { tabs: { key: string; label: string; count?: number }[]; value: string; onChange: (k: string) => void }) {
  return <div role="tablist" className="no-print mb-4 flex gap-1 overflow-x-auto border-b border-line">{tabs.map((t) => <button key={t.key} role="tab" aria-selected={value === t.key} onClick={() => onChange(t.key)} className={cx('-mb-px whitespace-nowrap border-b-2 px-4 py-2 text-sm font-semibold', value === t.key ? 'border-terracotta text-forest' : 'border-transparent text-muted hover:text-charcoal')}>{t.label}{t.count !== undefined && <span className="ml-1.5 rounded-full bg-ivory px-1.5 text-xs">{t.count}</span>}</button>)}</div>;
}

// ---------- fields ----------
export function Field({ label, error, hint, children, className }: { label: string; error?: string; hint?: string; children: ReactNode; className?: string }) {
  return <label className={cx('block', className)}><span className="label">{label}</span>{children}{hint && !error && <span className="mt-1 block text-xs text-muted">{hint}</span>}{error && <span role="alert" className="mt-1 block text-xs font-medium text-danger-ink">{error}</span>}</label>;
}
export const SearchBox = ({ value, onChange, placeholder = 'Search…' }: { value: string; onChange: (v: string) => void; placeholder?: string }) => {
  const [v, setV] = useState(value); useEffect(() => setV(value), [value]); const t = useRef<ReturnType<typeof setTimeout>>();
  return <input className="input min-w-[220px]" type="search" aria-label={placeholder} placeholder={placeholder} value={v} onChange={(e) => { setV(e.target.value); clearTimeout(t.current); t.current = setTimeout(() => onChange(e.target.value), 250); }} />;
};
export const Select = ({ value, onChange, options, placeholder, label }: { value: string; onChange: (v: string) => void; options: { value: string; label: string }[]; placeholder?: string; label?: string }) =>
  <select className="input w-auto min-w-[150px]" aria-label={label ?? placeholder} value={value} onChange={(e) => onChange(e.target.value)}>{placeholder !== undefined && <option value="">{placeholder}</option>}{options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>;

// ---------- overlays ----------
export function Modal({ open, onClose, title, children, footer, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode; wide?: boolean }) {
  useEffect(() => { if (!open) return; const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose(); document.addEventListener('keydown', k); const p = document.body.style.overflow; document.body.style.overflow = 'hidden'; return () => { document.removeEventListener('keydown', k); document.body.style.overflow = p; }; }, [open, onClose]);
  if (!open) return null;
  return <div className="no-print fixed inset-0 z-50 flex items-end justify-center bg-charcoal/45 p-0 sm:items-center sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
    <div role="dialog" aria-modal="true" aria-label={title} className={cx('flex max-h-[92vh] w-full flex-col rounded-t-2xl bg-white shadow-xl sm:rounded-2xl', wide ? 'sm:max-w-3xl' : 'sm:max-w-lg')}>
      <header className="flex items-center justify-between border-b border-line px-5 py-3"><h2 className="!text-[1.1rem]">{title}</h2><button aria-label="Close" onClick={onClose} className="rounded p-1 hover:bg-ivory"><X className="h-5 w-5" /></button></header>
      <div className="overflow-y-auto p-5">{children}</div>{footer && <footer className="flex justify-end gap-2 border-t border-line px-5 py-3">{footer}</footer>}</div></div>;
}
export function Drawer({ open, onClose, title, children, width = 'max-w-md' }: { open: boolean; onClose: () => void; title: string; children: ReactNode; width?: string }) {
  useEffect(() => { if (!open) return; const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose(); document.addEventListener('keydown', k); return () => document.removeEventListener('keydown', k); }, [open, onClose]);
  if (!open) return null;
  return <div className="no-print fixed inset-0 z-50 bg-charcoal/30" onMouseDown={(e) => e.target === e.currentTarget && onClose()}><aside role="dialog" aria-label={title} className={cx('absolute inset-y-0 right-0 flex w-full flex-col bg-white shadow-xl', width)}>
    <header className="flex items-center justify-between border-b border-line px-5 py-3"><h2 className="!text-[1.1rem]">{title}</h2><button aria-label="Close" onClick={onClose} className="rounded p-1 hover:bg-ivory"><X className="h-5 w-5" /></button></header><div className="flex-1 overflow-y-auto p-5">{children}</div></aside></div>;
}

// ---------- generic form dialog (server-side validation errors are shown per field) ----------
export type FieldDef = { name: string; label: string; type?: 'text' | 'textarea' | 'number' | 'select' | 'date' | 'checkbox'; options?: { value: string; label: string }[]; placeholder?: string; hint?: string; required?: boolean; className?: string };
type Result = { ok: true; data?: any } | { ok: false; error: ApiError };
export function FormModal({ open, onClose, title, intro, fields, initial = {}, submitLabel = 'Save', danger, onSubmit }: { open: boolean; onClose: () => void; title: string; intro?: ReactNode; fields: FieldDef[]; initial?: Record<string, any>; submitLabel?: string; danger?: boolean; onSubmit: (v: Record<string, any>) => Promise<Result> }) {
  const [v, setV] = useState<Record<string, any>>(initial); const [err, setErr] = useState<Record<string, string>>({}); const [busy, setBusy] = useState(false);
  useEffect(() => { if (open) { setV(initial); setErr({}); } /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [open]);
  async function go(e: React.FormEvent) { e.preventDefault(); const local: Record<string, string> = {}; fields.forEach((f) => { if (f.required && f.type !== 'checkbox' && !String(v[f.name] ?? '').trim()) local[f.name] = `${f.label} is required`; }); setErr(local); if (Object.keys(local).length) return;
    setBusy(true); const r = await onSubmit(v); setBusy(false); if (r.ok) onClose(); else if (r.error.fields) setErr(r.error.fields); }
  return <Modal open={open} onClose={onClose} title={title} footer={<><button type="button" className="btn-ghost" onClick={onClose}>Cancel</button><button form="fm" className={danger ? 'btn-danger' : 'btn-primary'} disabled={busy}>{busy && <Spinner />}{submitLabel}</button></>}>
    <form id="fm" onSubmit={go} className="space-y-4" noValidate>{intro && <p className="text-sm text-muted">{intro}</p>}
      {fields.map((f) => <div key={f.name} className={f.className}>{f.type === 'checkbox'
        ? <label className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-1 h-4 w-4 accent-[#24483B]" checked={!!v[f.name]} onChange={(e) => setV({ ...v, [f.name]: e.target.checked })} /><span>{f.label}{f.hint && <span className="block text-xs text-muted">{f.hint}</span>}</span></label>
        : <Field label={f.label + (f.required ? ' *' : '')} error={err[f.name]} hint={f.hint}>{f.type === 'textarea' ? <textarea className="input min-h-[88px]" value={v[f.name] ?? ''} placeholder={f.placeholder} onChange={(e) => setV({ ...v, [f.name]: e.target.value })} />
          : f.type === 'select' ? <select className="input" value={v[f.name] ?? ''} onChange={(e) => setV({ ...v, [f.name]: e.target.value })}><option value="">Select…</option>{f.options?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
          : <input className="input" type={f.type ?? 'text'} value={v[f.name] ?? ''} placeholder={f.placeholder} onChange={(e) => setV({ ...v, [f.name]: e.target.value })} />}</Field>}</div>)}
      {err._ && <p role="alert" className="text-sm text-danger-ink">{err._}</p>}</form></Modal>;
}

// ---------- table ----------
export type Col<T> = { key: string; header: ReactNode; render?: (r: T) => ReactNode; sort?: string; className?: string };
export function DataTable<T>({ cols, rows, onRow, sort, dir, onSort, empty }: { cols: Col<T>[]; rows: T[]; onRow?: (r: T) => void; sort?: string; dir?: 'asc' | 'desc'; onSort?: (k: string) => void; empty?: ReactNode }) {
  if (!rows.length) return <>{empty ?? <Empty />}</>;
  return <div className="overflow-x-auto"><table className="w-full border-collapse text-sm"><thead className="border-b border-line bg-ivory/60"><tr>{cols.map((c) => <th key={c.key} className="th" aria-sort={c.sort && sort === c.sort ? (dir === 'asc' ? 'ascending' : 'descending') : undefined}>
    {c.sort && onSort ? <button className="inline-flex items-center gap-1 hover:text-charcoal" onClick={() => onSort(c.sort!)}>{c.header}<ArrowUpDown className={cx('h-3 w-3', sort === c.sort && 'text-terracotta-ink')} /></button> : c.header}</th>)}</tr></thead>
    <tbody className="divide-y divide-line">{rows.map((r, i) => <tr key={i} className={cx(onRow && 'cursor-pointer hover:bg-ivory/50')} onClick={() => onRow?.(r)}>{cols.map((c) => <td key={c.key} className={cx('td', c.className)}>{c.render ? c.render(r) : String((r as any)[c.key] ?? '—')}</td>)}</tr>)}</tbody></table></div>;
}
export function Pager({ page, pageSize, total, onPage }: { page: number; pageSize: number; total: number; onPage: (p: number) => void }) {
  const pages = Math.max(1, Math.ceil(total / pageSize)); if (total <= pageSize) return <p className="px-1 pt-3 text-xs text-muted">{total} record{total === 1 ? '' : 's'}</p>;
  return <div className="no-print flex items-center justify-between px-1 pt-3 text-sm"><span className="text-xs text-muted">{(page - 1) * pageSize + 1}–{Math.min(page * pageSize, total)} of {total}</span><div className="flex items-center gap-1"><button className="btn-ghost !px-2 !py-1" disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label="Previous page"><ChevronLeft className="h-4 w-4" /></button><span className="px-2 text-xs">Page {page} of {pages}</span><button className="btn-ghost !px-2 !py-1" disabled={page >= pages} onClick={() => onPage(page + 1)} aria-label="Next page"><ChevronRight className="h-4 w-4" /></button></div></div>;
}
export function Stepper({ steps, current }: { steps: string[]; current: number }) {
  return <ol className="mb-6 flex flex-wrap gap-x-4 gap-y-2" aria-label="Progress">{steps.map((s, i) => <li key={s} className="flex items-center gap-2 text-sm" aria-current={i === current ? 'step' : undefined}><span className={cx('flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold', i < current ? 'bg-success text-white' : i === current ? 'bg-terracotta text-white' : 'bg-line text-muted')}>{i < current ? <Check className="h-3.5 w-3.5" /> : i + 1}</span><span className={cx(i === current ? 'font-semibold text-forest' : 'text-muted')}>{s}</span></li>)}</ol>;
}
export function Timeline({ items }: { items: { at: string; title: ReactNode; sub?: ReactNode }[] }) {
  return <ol className="relative ml-2 space-y-4 border-l border-line pl-5">{items.map((t, i) => <li key={i} className="relative"><span className="absolute -left-[26px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-forest ring-1 ring-forest/30" /><div className="text-sm font-semibold">{t.title}</div><div className="text-xs text-muted">{new Date(t.at).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}</div>{t.sub && <div className="mt-0.5 text-sm text-charcoal/80">{t.sub}</div>}</li>)}</ol>;
}
export const KV = ({ k, v }: { k: string; v: ReactNode }) => <div className="flex items-start justify-between gap-4 border-b border-line py-2 text-sm last:border-0"><dt className="text-muted">{k}</dt><dd className="text-right font-medium">{v ?? '—'}</dd></div>;
