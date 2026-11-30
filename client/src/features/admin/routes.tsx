import { Route } from 'react-router-dom';
import Dashboard from '@/features/dashboard/Dashboard';
import VendorList from '@/features/vendors/VendorList'; import VendorNew from '@/features/vendors/VendorNew'; import VendorProfile from '@/features/vendors/VendorProfile'; import Directory from '@/features/vendors/Directory'; import Grievances from '@/features/vendors/Grievances';
import Stalls from '@/features/stalls/Stalls'; import Facilities from '@/features/facilities/Facilities';
import ReportList from '@/features/reports/ReportList'; import ReportDetail from '@/features/reports/ReportDetail'; import Maintenance from '@/features/reports/Maintenance';
import Revenue from '@/features/revenue/Revenue'; import FeeSchedules from '@/features/revenue/FeeSchedules'; import Receipts from '@/features/revenue/Receipts'; import Ledger from '@/features/revenue/Ledger';
import CultureAdmin from '@/features/culture/CultureAdmin'; import Artisans from '@/features/culture/Artisans'; import Events from '@/features/culture/Events';
import Analytics from '@/features/analytics/Analytics'; import ReportCentre from '@/features/analytics/ReportCentre';
import Users from './Users'; import Audit from './Audit'; import Settings from './Settings';
import { useAuth } from '@/store/auth'; import { Navigate } from 'react-router-dom'; import type { ReactNode } from 'react';

const AdminOnly = ({ children }: { children: ReactNode }) => { const { user } = useAuth(); return user?.role === 'admin' ? <>{children}</> : <Navigate to="/admin" replace />; };
export const adminRoutes = <>
  <Route index element={<Dashboard />} />
  <Route path="vendors" element={<VendorList />} /><Route path="vendors/new" element={<VendorNew />} /><Route path="vendors/:id" element={<VendorProfile />} />
  <Route path="stalls" element={<Stalls />} /><Route path="directory" element={<Directory />} /><Route path="grievances" element={<Grievances />} />
  <Route path="facilities" element={<Facilities />} /><Route path="reports" element={<ReportList />} /><Route path="reports/:id" element={<ReportDetail />} /><Route path="maintenance" element={<Maintenance />} />
  <Route path="revenue" element={<AdminOnly><Revenue /></AdminOnly>} /><Route path="fees" element={<AdminOnly><FeeSchedules /></AdminOnly>} /><Route path="receipts" element={<AdminOnly><Receipts /></AdminOnly>} /><Route path="reconciliation" element={<AdminOnly><Receipts reconcile /></AdminOnly>} /><Route path="ledger" element={<AdminOnly><Ledger /></AdminOnly>} />
  <Route path="culture" element={<CultureAdmin />} /><Route path="artisans" element={<Artisans />} /><Route path="events" element={<Events />} />
  <Route path="analytics" element={<Analytics />} /><Route path="report-centre" element={<ReportCentre />} />
  <Route path="users" element={<AdminOnly><Users /></AdminOnly>} /><Route path="audit" element={<AdminOnly><Audit /></AdminOnly>} /><Route path="settings" element={<AdminOnly><Settings /></AdminOnly>} />
</>;
