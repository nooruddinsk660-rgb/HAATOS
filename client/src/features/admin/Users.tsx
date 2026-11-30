import { useGet, useAct } from '@/hooks/useApi';
import { useAuth } from '@/store/auth';
import { Badge, Card, DataTable, DemoTag, ErrorBox, Loading, PageHeader } from '@/components/ui';
import { fmtDateTime } from '@/utils/format';

export default function Users() {
  const { user } = useAuth(); const { data, error } = useGet<any[]>('/users'); const { run } = useAct();
  return <><PageHeader title="Users and roles" sub="Administrators manage access. At least one active administrator is always required." demo />
    <Card pad={false}>{error ? <div className="p-4"><ErrorBox error={error} /></div> : !data ? <Loading /> : <div className="p-2"><DataTable rows={data} cols={[{ key: 'name', header: 'User', render: (u: any) => <><b>{u.name}</b>{u.id === user?.id && <span className="ml-2"><Badge tone="g">You</Badge></span>}<span className="block text-xs text-muted">{u.email}</span></> },
      { key: 'role', header: 'Role', render: (u: any) => <select className="input w-auto py-1" aria-label={`Role for ${u.name}`} value={u.role} onChange={(e) => run('post', `/users/${u.id}/role`, { role: e.target.value }, 'Role updated')}><option value="admin">Administrator</option><option value="supervisor">Supervisor</option>{u.vendorId && <option value="vendor">Vendor</option>}</select> },
      { key: 'active', header: 'Access', render: (u: any) => <label className="inline-flex items-center gap-2"><input type="checkbox" className="h-4 w-4 accent-[#24483B]" checked={u.active} onChange={(e) => run('post', `/users/${u.id}/role`, { role: u.role, active: e.target.checked }, e.target.checked ? 'Access restored' : 'Access suspended')} /><span className="text-xs">{u.active ? 'Active' : 'Suspended'}</span></label> }, { key: 'last', header: 'Last sign-in', render: (u: any) => fmtDateTime(u.lastLogin) }]} /></div>}</Card>
    <div className="mt-5 grid gap-5 md:grid-cols-3">{[['Administrator', 'Full access: configuration, fees, revenue, allocation, users, audit logs.'], ['Supervisor', 'Field operations: verification checks, inspections, complaints and maintenance. No financial configuration or system administration.'], ['Vendor', 'Own profile, stall, permit, fee schedule, receipts, listing, experience requests and grievances. Cannot change fees or allocate stalls.']].map(([t, d]) => <Card key={t} title={t}><p className="text-sm text-muted">{d}</p></Card>)}</div><p className="mt-3 text-xs text-muted"><DemoTag /> Every role change is written to the audit log.</p></>;
}
