import { useGet } from '@/hooks/useApi';
import { useRange } from '@/store/range';
import { Card, DemoTag, ErrorBox, Loading, PageHeader } from '@/components/ui';
import { Donut, HBars, MultiBars, TrendArea } from '@/components/charts';

export default function Analytics() {
  const { from, to } = useRange(); const { data: d, error } = useGet<any>('/analytics', { from, to });
  if (!d) return error ? <ErrorBox error={error} /> : <Loading />;
  return <><PageHeader title="Analytics" sub="Trends and comparisons for the selected period." demo />
    <div className="grid gap-5 lg:grid-cols-2">
      <Card title="Monthly trend: stall occupancy"><TrendArea data={d.occupancyTrend} y="occupancy" unit="%" /></Card>
      <Card title="Monthly trend: facility reports and resolutions"><MultiBars data={d.reportingTrend} keys={[{ key: 'reports', name: 'Reported' }, { key: 'resolved', name: 'Resolved', color: '#B96745' }]} /></Card>
      <Card title="Category comparison: vendors and occupied stalls"><MultiBars data={d.categoryComparison.map((c: any) => ({ label: c.name.replace(' and ', ' & ').slice(0, 14), vendors: c.value, stalls: c.stalls }))} keys={[{ key: 'vendors', name: 'Approved vendors' }, { key: 'stalls', name: 'Occupied stalls', color: '#D2AD65' }]} /></Card>
      <Card title="Resolution performance: average hours to resolve"><HBars data={d.resolutionPerformance.map((p: any) => ({ name: p.name, value: p.avgHours }))} unit=" h" color="#B96745" /></Card>
      <Card title="Vendor participation: cultural booking requests by provider"><HBars data={d.vendorParticipation.map((p: any) => ({ name: p.name.replace(' Profile', ''), value: p.value })).sort((a: any, b: any) => b.value - a.value)} /></Card>
      {d.revenueComposition ? <Card title="Revenue composition (recorded)"><Donut data={d.revenueComposition} money /></Card> : <Card title="Revenue"><p className="py-10 text-center text-sm text-muted">Financial analytics are restricted to administrators.</p></Card>}
      {d.collectionTrend && <Card title="Monthly authorised collection" className="lg:col-span-2"><MultiBars data={d.collectionTrend} keys={[{ key: 'recorded', name: 'Recorded' }, { key: 'confirmed', name: 'Confirmed', color: '#B96745' }]} money /></Card>}</div>
    <p className="mt-3 text-xs text-muted"><DemoTag /> All series are computed from the database for the chosen range.</p></>;
}
