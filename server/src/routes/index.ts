import type { RouteDef } from '../core/router';
import { authRoutes } from './auth'; import { dashboardRoutes } from './dashboard'; import { vendorRoutes } from './vendors'; import { stallRoutes } from './stalls'; import { facilityRoutes } from './facilities';
import { reportRoutes } from './reports'; import { revenueRoutes } from './revenue'; import { cultureRoutes } from './culture'; import { publicRoutes } from './public'; import { adminRoutes } from './admin';
import { analyticsRoutes } from './analytics'; import { vendorPortalRoutes } from './vendorPortal';

export const routes: RouteDef[] = [...authRoutes, ...dashboardRoutes, ...vendorRoutes, ...stallRoutes, ...facilityRoutes, ...reportRoutes, ...revenueRoutes, ...cultureRoutes, ...publicRoutes, ...adminRoutes, ...analyticsRoutes, ...vendorPortalRoutes];
export { dispatch } from '../core/router';
