import { RotateCcw } from 'lucide-react';
import { LABELS, type FeeCategory } from '@shared/types';
import { useGet, useAct } from '@/hooks/useApi';
import { Card, DemoTag, ErrorBox, KV, Loading, PageHeader } from '@/components/ui';

export default function Settings() {
  const { data: m, error } = useGet<any>('/settings'); const { run } = useAct();
  if (!m) return error ? <ErrorBox error={error} /> : <Loading />;
  const s = m.settings; const el: FeeCategory[] = s.allocationEligibleCategories;
  return <><PageHeader title="Settings" sub="System configuration. Changes are audit-logged." demo />
    <div className="grid gap-5 lg:grid-cols-2">
      <Card title="Market"><dl><KV k="Name" v={m.name} /><KV k="City" v={`${m.city}, ${m.state}`} /><KV k="Blocks" v={m.blocks.join(', ')} /><KV k="Currency" v={s.currency} /></dl><p className="mt-3 text-xs text-muted">Only the broad pilot context (Maheshtala, West Bengal) is used. No private address, PIN code or personal coordinates are stored anywhere in this system.</p></Card>
      <Card title="Demonstration mode"><label className="flex items-start gap-3 text-sm"><input type="checkbox" className="mt-1 h-4 w-4 accent-[#24483B]" checked={s.demoMode} onChange={(e) => run('put', '/settings', { demoMode: e.target.checked }, 'Setting saved')} /><span><b>Allow simulated receipts</b><span className="block text-muted">While on, finance staff can record simulated receipts and the interface labels all records as illustrative. Turn off to block manual receipt entry. No real payment integration exists.</span></span></label></Card>
      <Card title="Maintenance allocation: eligible fee categories" className="lg:col-span-2"><p className="mb-3 text-sm text-muted">Only confirmed receipts in these categories count as “legally available for allocation” in the ledger. Set this according to approved policy.</p><div className="flex flex-wrap gap-4">{(Object.keys(LABELS.fee) as FeeCategory[]).map((c) => <label key={c} className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-4 w-4 accent-[#24483B]" checked={el.includes(c)} onChange={(e) => run('put', '/settings', { allocationEligibleCategories: e.target.checked ? [...el, c] : el.filter((x) => x !== c) }, 'Eligibility updated')} />{LABELS.fee[c]}</label>)}</div></Card>
      {__DEMO__ && <Card title="Browser demo data" className="lg:col-span-2"><p className="mb-3 text-sm text-muted">This build runs entirely in your browser and keeps changes in local storage. Reset to start again from the original sample data.</p><button className="btn-danger" onClick={async () => { const { resetDemo } = await import('@/services/local'); resetDemo(); try { localStorage.removeItem('haatos-token'); } catch { /* ignore */ } location.reload(); }}><RotateCcw className="h-4 w-4" />Reset demo data</button></Card>}
      <Card title="Safeguards" className="lg:col-span-2"><ul className="list-disc space-y-1.5 pl-5 text-sm text-muted"><li>No real payment gateway or government account integration. Any future integration needs express authorisation and an approved provider.</li><li>Fee schedules and allocations require an administrator and are written to the audit log.</li><li>Public pages never show contact details unless a vendor opts in, and never show internal identifiers or documents.</li></ul></Card></div><p className="mt-3 text-xs text-muted"><DemoTag /></p></>;
}
