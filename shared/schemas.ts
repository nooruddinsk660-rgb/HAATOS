import { z } from 'zod';
import { VENDOR_CATEGORIES, CULTURE_CATEGORIES } from './types';

const trimmed = (min: number, max: number, label: string) => z.string().trim().min(min, `${label} must be at least ${min} characters`).max(max, `${label} must be at most ${max} characters`);
const phone = z.string().trim().regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit mobile number');
const isoDate = z.string().refine((v) => !Number.isNaN(Date.parse(v)), 'Enter a valid date');
const csvList = z.preprocess((v) => (typeof v === 'string' ? v.split(',').map((x) => x.trim()).filter(Boolean) : v), z.array(z.string().max(60)).max(15));

export const loginSchema = z.object({ email: z.string().trim().email('Enter a valid email'), password: z.string().min(1, 'Password is required') });

export const vendorStep1 = z.object({ name: trimmed(2, 80, 'Name'), contact: phone });
export const vendorStep2 = z.object({
  business: trimmed(2, 80, 'Business name'), category: z.enum(VENDOR_CATEGORIES, { errorMap: () => ({ message: 'Select a trade category' }) }),
  products: csvList.refine((a) => a.length > 0, 'List at least one product'), description: z.string().trim().max(400).default(''), schedule: z.string().trim().max(80).default('Daily, 7:00 am – 8:00 pm'),
});
export const vendorStep3 = z.object({ preferredZone: z.enum(['A', 'B', 'C', 'D', 'E', 'F', 'any']).default('any') });
export const vendorStep4 = z.object({ docs: z.array(z.object({ name: trimmed(2, 80, 'Document name'), type: z.string().max(40) })).max(6).default([]) });
export const vendorInput = vendorStep1.merge(vendorStep2).merge(vendorStep3).merge(vendorStep4).extend({ saveDraft: z.boolean().default(false), listPublic: z.boolean().default(true) });
export const vendorDraftInput = vendorStep1.partial().merge(vendorStep2.partial()).merge(vendorStep3.partial()).merge(vendorStep4.partial()).extend({ saveDraft: z.literal(true), name: trimmed(2, 80, 'Name') });
export const vendorUpdate = z.object({ name: trimmed(2, 80, 'Name').optional(), business: trimmed(2, 80, 'Business name').optional(), category: z.enum(VENDOR_CATEGORIES).optional(), products: csvList.optional(), description: z.string().trim().max(400).optional(), schedule: z.string().trim().max(80).optional(), listPublic: z.boolean().optional(), contactPublic: z.boolean().optional(), preferredZone: z.string().max(5).optional() });
export const reviewInput = z.object({ decision: z.enum(['approve', 'reject', 'start_review', 'verify', 'reject_verification']), remarks: z.string().trim().max(400).optional() });
export const deactivateInput = z.object({ reason: trimmed(5, 300, 'Reason') });

export const stallAssignInput = z.object({ vendorId: z.string().min(1, 'Select a vendor') });
export const stallStatusInput = z.object({ status: z.enum(['available', 'occupied', 'reserved', 'maintenance', 'unavailable']), remarks: trimmed(3, 300, 'Remarks') });
export const inspectionInput = z.object({ notes: trimmed(3, 400, 'Inspection notes') });
export const facilityStatusInput = z.object({ status: z.enum(['operational', 'needs_attention', 'out_of_service']), remarks: trimmed(3, 300, 'Remarks') });

export const reportCategories = ['broken_lighting', 'water_shortage', 'unclean_toilet', 'waste_accumulation', 'blocked_drainage', 'damaged_walkway', 'accessibility', 'other'] as const;
export const publicReportInput = z.object({
  facilityId: z.string().min(1), category: z.enum(reportCategories, { errorMap: () => ({ message: 'Select an issue type' }) }),
  description: trimmed(10, 600, 'Description'), reporterContact: z.string().trim().max(80).optional(),
  photo: z.object({ name: z.string().max(120), size: z.number().max(5_000_000, 'Photo must be under 5 MB'), dataUrl: z.string().max(260_000).optional() }).optional(),
});
export const assignInput = z.object({ assignedTo: trimmed(2, 80, 'Assignee'), priority: z.enum(['low', 'medium', 'high']).optional() });
export const reportStatusInput = z.object({ status: z.enum(['reported', 'assigned', 'in_progress', 'resolved', 'reopened', 'rejected']), remarks: z.string().trim().max(500).optional() });

export const feeInput = z.object({
  name: trimmed(3, 90, 'Fee name'), category: z.enum(['stall_fee', 'market_rental', 'parking', 'event_space', 'other_commercial']), applies: trimmed(2, 90, 'Applicable category'),
  amount: z.coerce.number().positive('Amount must be greater than zero').max(1_000_000), unit: trimmed(2, 30, 'Unit'), effective: isoDate, expiry: isoDate.optional().or(z.literal('')),
  authRef: trimmed(3, 60, 'Authorising reference'), eligibleForAllocation: z.boolean().default(false),
}).refine((v) => !v.expiry || Date.parse(v.expiry) > Date.parse(v.effective), { path: ['expiry'], message: 'Expiry must be after the effective date' });
export const approvalInput = z.object({ decision: z.enum(['submit', 'approve', 'reject']), remarks: z.string().trim().max(300).optional() });
export const receiptInput = z.object({ category: z.enum(['stall_fee', 'market_rental', 'parking', 'event_space', 'other_commercial']), payerRef: trimmed(2, 60, 'Payer reference'), vendorId: z.string().optional(), amount: z.coerce.number().positive().max(1_000_000), date: isoDate, note: z.string().max(200).optional() });
export const reconInput = z.object({ status: z.enum(['unmatched', 'matched', 'needs_review', 'reversed']), note: z.string().trim().max(200).optional() });
export const budgetInput = z.object({ label: trimmed(3, 90, 'Label'), fy: trimmed(4, 20, 'Financial year'), approved: z.coerce.number().positive().max(100_000_000), authRef: trimmed(3, 60, 'Authorising reference') });
export const expenseInput = z.object({ budgetId: z.string().min(1), date: isoDate, description: trimmed(3, 160, 'Description'), amount: z.coerce.number().positive().max(100_000_000), facilityId: z.string().optional() });

export const providerInput = z.object({ name: trimmed(2, 80, 'Name'), craft: z.enum(CULTURE_CATEGORIES as [string, ...string[]]), story: z.string().trim().max(800).default(''), history: z.string().trim().max(800).default(''), materials: z.string().trim().max(300).default(''), methods: z.string().trim().max(500).default(''), significance: z.string().trim().max(500).default(''), languages: csvList, consent: z.object({ profile: z.boolean(), photo: z.boolean(), audio: z.boolean() }) });
export const experienceInput = z.object({ providerId: z.string().min(1), name: trimmed(3, 90, 'Name'), category: z.enum(CULTURE_CATEGORIES as [string, ...string[]]), description: trimmed(10, 600, 'Description'), location: trimmed(2, 90, 'Location'), durationMins: z.coerce.number().int().min(15).max(480), price: z.coerce.number().min(0).max(100000).optional(), languages: csvList, capacity: z.coerce.number().int().min(1).max(40), availableDates: z.array(isoDate).min(1, 'Add at least one date'), requirements: z.string().max(300).default('') });
export const bookingInput = z.object({ experienceId: z.string().min(1), visitorName: trimmed(2, 80, 'Name'), visitorContact: z.string().trim().refine((v) => /^[6-9]\d{9}$/.test(v) || /^\S+@\S+\.\S+$/.test(v), 'Enter a valid email or 10-digit mobile number'), date: isoDate, party: z.coerce.number().int().min(1).max(20), note: z.string().max(300).optional() });
export const bookingStatusInput = z.object({ status: z.enum(['pending', 'accepted', 'declined', 'cancelled', 'completed']), remarks: z.string().trim().max(300).optional() });
export const inviteInput = z.object({ message: z.string().trim().max(300).optional() });

export const grievanceInput = z.object({ subject: trimmed(4, 100, 'Subject'), body: trimmed(10, 800, 'Details') });
export const userRoleInput = z.object({ role: z.enum(['admin', 'supervisor', 'vendor']), active: z.boolean().optional() });
export const settingsInput = z.object({ demoMode: z.boolean().optional(), allocationEligibleCategories: z.array(z.enum(['stall_fee', 'market_rental', 'parking', 'event_space', 'other_commercial'])).optional() });
export type VendorInput = z.infer<typeof vendorInput>;
