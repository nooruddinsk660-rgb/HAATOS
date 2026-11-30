export const inr = (n: number) => '₹' + Math.round(n).toLocaleString('en-IN');
export const fmtDate = (iso?: string) => (iso ? new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—');
export const fmtDateTime = (iso?: string) => (iso ? new Date(iso).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—');
export const iso = (d: Date) => d.toISOString();
export const addDays = (d: Date, n: number) => new Date(d.getTime() + n * 86400000);
export const monthKey = (d: Date | string) => { const x = new Date(d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}`; };
export const monthLabel = (k: string) => new Date(k + '-01T00:00:00').toLocaleDateString('en-IN', { month: 'short', year: '2-digit' });
export const uid = (p: string, n = 6) => `${p}-${Math.random().toString(36).slice(2, 2 + n).toUpperCase()}`;
export function maskContact(c: string) { const d = c.replace(/\D/g, ''); return d.length >= 6 ? `${d.slice(0, 2)}••••••${d.slice(-2)}` : '••••••'; }
export function hashStr(s: string) { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(16); }
export function toCSV(columns: string[], rows: (string | number | null | undefined)[][]) {
  const esc = (v: unknown) => { const s = v == null ? '' : String(v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  return [columns.map(esc).join(','), ...rows.map((r) => r.map(esc).join(','))].join('\n');
}
export function inRange(dateIso: string, from?: string, to?: string) { const t = new Date(dateIso).getTime(); return (!from || t >= new Date(from).getTime()) && (!to || t <= new Date(to).getTime() + 86399999); }
