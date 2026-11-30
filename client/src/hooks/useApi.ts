import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, ApiError } from '@/services/api';
import { useToast } from '@/store/toast';

export function useGet<T = any>(path: string | null, query?: Record<string, string | number | undefined | null>, opts?: { enabled?: boolean }) {
  return useQuery<T, ApiError>({ queryKey: [path, query ?? {}], queryFn: () => api.get<T>(path!, query), enabled: path !== null && opts?.enabled !== false, placeholderData: (p) => p });
}
// Runs a mutation, toasts the outcome and refreshes every cached query. Returns { run, busy, fields }.
export function useAct() {
  const qc = useQueryClient(); const toast = useToast();
  const m = useMutation<any, ApiError, { method: 'post' | 'put' | 'del'; path: string; body?: unknown }>({ mutationFn: ({ method, path, body }) => (method === 'del' ? api.del(path) : api[method](path, body)) });
  async function run(method: 'post' | 'put' | 'del', path: string, body?: unknown, ok?: string): Promise<{ ok: true; data: any } | { ok: false; error: ApiError }> {
    try { const data = await m.mutateAsync({ method, path, body }); if (ok) toast(ok); await qc.invalidateQueries(); return { ok: true, data }; }
    catch (e) { const err = e as ApiError; if (!err.fields) toast(err.message, 'err'); return { ok: false, error: err }; }
  }
  return { run, busy: m.isPending };
}
