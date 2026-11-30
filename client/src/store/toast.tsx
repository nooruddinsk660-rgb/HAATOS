import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import { CheckCircle2, AlertTriangle, X } from 'lucide-react';
type T = { id: number; text: string; tone: 'ok' | 'err' };
const Ctx = createContext<(text: string, tone?: T['tone']) => void>(() => {});
export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<T[]>([]);
  const push = useCallback((text: string, tone: T['tone'] = 'ok') => { const id = Date.now() + Math.random(); setItems((s) => [...s, { id, text, tone }]); setTimeout(() => setItems((s) => s.filter((x) => x.id !== id)), 4500); }, []);
  return <Ctx.Provider value={push}>{children}
    <div className="no-print fixed bottom-4 right-4 z-[100] flex w-[min(92vw,380px)] flex-col gap-2" role="status" aria-live="polite">
      {items.map((t) => <div key={t.id} className={`card flex items-start gap-3 border-l-4 p-3 text-sm ${t.tone === 'ok' ? 'border-l-success' : 'border-l-danger'}`}>
        {t.tone === 'ok' ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" /> : <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-danger-ink" />}<span className="flex-1">{t.text}</span>
        <button aria-label="Dismiss" onClick={() => setItems((s) => s.filter((x) => x.id !== t.id))}><X className="h-4 w-4 text-muted" /></button></div>)}
    </div></Ctx.Provider>;
}
export const useToast = () => useContext(Ctx);
