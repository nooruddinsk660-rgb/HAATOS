import { toCSV } from '@shared/util';
export class ApiError extends Error { constructor(public status: number, message: string, public fields?: Record<string, string>) { super(message); } }
const TOKEN_KEY = 'haatos-token';
export const getToken = () => { try { return localStorage.getItem(TOKEN_KEY); } catch { return null; } };
export const setToken = (t: string | null) => { try { t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY); } catch { /* storage unavailable */ } };

type Opts = { query?: Record<string, string | number | undefined | null>; body?: unknown };
const clean = (q?: Opts['query']) => Object.fromEntries(Object.entries(q ?? {}).filter(([, v]) => v !== undefined && v !== null && v !== '').map(([k, v]) => [k, String(v)]));

async function request<T>(method: string, path: string, o: Opts = {}): Promise<T> {
  const query = clean(o.query); let status: number; let body: any;
  if (__DEMO__) {
    const { localRequest } = await import('./local'); ({ status, body } = await localRequest(method, path, query, o.body, getToken()));
  } else {
    const qs = Object.keys(query).length ? '?' + new URLSearchParams(query).toString() : '';
    const res = await fetch('/api' + path + qs, { method, headers: { 'content-type': 'application/json', ...(getToken() ? { authorization: `Bearer ${getToken()}` } : {}) }, body: o.body === undefined ? undefined : JSON.stringify(o.body) });
    status = res.status; body = await res.json().catch(() => ({}));
  }
  if (status >= 400) throw new ApiError(status, body?.error ?? 'Something went wrong', body?.fields);
  return body as T;
}
export const api = {
  get: <T = any>(path: string, query?: Opts['query']) => request<T>('GET', path, { query }),
  post: <T = any>(path: string, body?: unknown) => request<T>('POST', path, { body }),
  put: <T = any>(path: string, body?: unknown) => request<T>('PUT', path, { body }),
  del: <T = any>(path: string) => request<T>('DELETE', path),
};
export function downloadCSV(r: { filename: string; csv: string }) {
  const url = URL.createObjectURL(new Blob(['\ufeff' + r.csv], { type: 'text/csv;charset=utf-8' })); const a = document.createElement('a'); a.href = url; a.download = r.filename; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export function downloadJSON(filename: string, data: unknown) { downloadCSV({ filename, csv: JSON.stringify(data, null, 2) }); }
export { toCSV };
