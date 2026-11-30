import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
export const PRESETS = [{ k: '1', label: 'Last month' }, { k: '3', label: 'Last 3 months' }, { k: '6', label: 'Last 6 months' }, { k: '12', label: 'Last 12 months' }];
const Ctx = createContext<{ preset: string; setPreset: (p: string) => void; from: string; to: string }>(null!);
export function RangeProvider({ children }: { children: ReactNode }) {
  const [preset, setPreset] = useState('6');
  const v = useMemo(() => { const now = new Date(); const n = Number(preset); return { preset, setPreset, from: new Date(now.getFullYear(), now.getMonth() - (n - 1), 1).toISOString(), to: now.toISOString() }; }, [preset]);
  return <Ctx.Provider value={v}>{children}</Ctx.Provider>;
}
export const useRange = () => useContext(Ctx);
