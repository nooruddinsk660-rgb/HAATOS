// Mongoose schemas for the optional MongoDB persistence adapter (set MONGODB_URI).
// Top-level fields are typed; nested arrays (history, timeline) are stored as sub-documents.
import { Schema, model, models, type Model } from 'mongoose';
const S = Schema.Types;
const opts = { versionKey: false as const, strict: false as const, _id: false };
const def = (name: string, fields: Record<string, unknown>): Model<any> => (models[name] as Model<any>) ?? model(name, new Schema({ id: { type: String, required: true, unique: true, index: true }, ...fields } as any, opts), name);

export const mongoModels = {
  users: def('users', { name: String, email: { type: String, index: true }, role: { type: String, enum: ['admin', 'supervisor', 'vendor'] }, vendorId: String, active: Boolean, passwordHash: String }),
  vendors: def('vendors', { name: String, business: String, category: String, stallId: String, applicationStatus: String, verification: String, permitStatus: String, contactHash: { type: String, index: true }, history: [S.Mixed], docs: [S.Mixed] }),
  stalls: def('stalls', { block: String, row: Number, col: Number, status: String, vendorId: String }),
  facilities: def('facilities', { type: String, name: String, x: Number, y: Number, status: String }),
  reports: def('reports', { tracking: { type: String, index: true }, facilityId: String, category: String, status: String, priority: String, createdAt: String, timeline: [S.Mixed] }),
  fees: def('fees', { name: String, category: String, amount: Number, approval: String }),
  receipts: def('receipts', { category: String, amount: Number, date: String, recon: String, simulated: Boolean }),
  budgets: def('budgets', { label: String, approved: Number }), expenses: def('expenses', { budgetId: String, amount: Number, date: String }),
  providers: def('providers', { name: String, craft: String, approved: Boolean, consent: S.Mixed }), experiences: def('experiences', { providerId: String, name: String, approved: Boolean }),
  bookings: def('bookings', { experienceId: String, status: String, date: String, history: [S.Mixed] }), events: def('events', {}), notices: def('notices', {}),
  grievances: def('grievances', {}), audit: def('audit', { at: String, action: String }), inspections: def('inspections', {}), notifications: def('notifications', {}),
};
export const metaModel = (models['meta'] as Model<any>) ?? model('meta', new Schema({ key: String, value: S.Mixed }, { versionKey: false }), 'meta');
