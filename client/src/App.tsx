import { BrowserRouter, MemoryRouter, Navigate, Route, Routes, Outlet } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider, useAuth, homeFor } from '@/store/auth';
import { ToastProvider } from '@/store/toast';
import { I18nProvider } from '@/i18n';
import type { Role } from '@shared/types';
import { Loading } from '@/components/ui';
import { AdminLayout } from '@/layouts/AdminLayout'; import { PublicLayout } from '@/layouts/PublicLayout'; import { VendorLayout } from '@/layouts/VendorLayout';
import Login from '@/pages/Login'; import NotFound from '@/pages/NotFound';
import { adminRoutes } from '@/features/admin/routes'; import { publicRoutes } from '@/features/market-discovery/routes'; import { vendorRoutes } from '@/features/vendor-portal/routes';

const qc = new QueryClient({ defaultOptions: { queries: { retry: false, refetchOnWindowFocus: false, staleTime: 15_000 } } });
function Guard({ roles }: { roles: Role[] }) {
  const { user, loading } = useAuth(); if (loading) return <Loading />;
  if (!user) return <Navigate to="/login" replace />; if (!roles.includes(user.role)) return <Navigate to={homeFor(user.role)} replace />; return <Outlet />;
}
export default function App() {
  const Router = __DEMO__ ? MemoryRouter : BrowserRouter;
  return <QueryClientProvider client={qc}><I18nProvider><ToastProvider><AuthProvider><Router>
    <Routes>
      <Route element={<PublicLayout />}>{publicRoutes}</Route>
      <Route path="/login" element={<Login />} />
      <Route element={<Guard roles={['admin', 'supervisor']} />}><Route path="/admin" element={<AdminLayout />}>{adminRoutes}</Route></Route>
      <Route element={<Guard roles={['vendor']} />}><Route path="/vendor" element={<VendorLayout />}>{vendorRoutes}</Route></Route>
      <Route path="*" element={<NotFound />} />
    </Routes></Router></AuthProvider></ToastProvider></I18nProvider></QueryClientProvider>;
}
