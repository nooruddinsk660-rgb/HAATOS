import type { Activity, AuditEntry, Booking, Budget, EventItem, Expense, Experience, Facility, FeeSchedule, Grievance, Inspection, Market, Notice, Notification, OccupancyPoint, Provider, Receipt, Report, Stall, User, Vendor } from '@shared/types';

export interface Db {
  market: Market; users: User[]; vendors: Vendor[]; stalls: Stall[]; facilities: Facility[]; reports: Report[]; fees: FeeSchedule[]; receipts: Receipt[];
  budgets: Budget[]; expenses: Expense[]; providers: Provider[]; experiences: Experience[]; bookings: Booking[]; events: EventItem[]; notices: Notice[];
  grievances: Grievance[]; audit: AuditEntry[]; inspections: Inspection[]; occupancy: OccupancyPoint[]; notifications: Notification[]; counters: Record<string, number>;
}
export type Persist = (db: Db) => void;
export class Store {
  constructor(public db: Db, private persist?: Persist) {}
  commit() { this.persist?.(this.db); }
  next(prefix: string, width = 4) { const n = (this.db.counters[prefix] = (this.db.counters[prefix] ?? 0) + 1); return `${prefix}-${String(n).padStart(width, '0')}`; }
}
export const activity = (by: string, action: string, remarks?: string, at = new Date()): Activity => ({ at: at.toISOString(), by, action, remarks });
