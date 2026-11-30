import { route, type RouteDef } from '../core/router';
import { dashboard } from '../services/analytics';
// Supervisors see operations only: financial figures are removed on the server, not just hidden in the UI.
export const dashboardRoutes: RouteDef[] = [route('GET', '/dashboard', ['admin', 'supervisor'], (c) => {
  const d: any = dashboard(c);
  if (c.user!.role !== 'admin') { delete d.kpis.authorisedCollections; delete d.charts.collectionTrend; d.reconciliation = null; d.pending = d.pending.filter((p: any) => !['fees', 'recon'].includes(p.key)); }
  return d;
})];
