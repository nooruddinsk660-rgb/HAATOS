// Shared domain types. Used by the API (server), the in-browser demo API and the React client.
export type Role = 'admin' | 'supervisor' | 'vendor' | 'public';

export const VENDOR_CATEGORIES = ['Vegetables', 'Fruits', 'Groceries', 'Clothing and Handloom', 'Food and Snacks', 'Handicrafts', 'Terracotta and Pottery', 'Fish and Meat', 'Flowers', 'Household Goods'] as const;
export type VendorCategory = (typeof VENDOR_CATEGORIES)[number];

export type ApplicationStatus = 'draft' | 'submitted' | 'under_review' | 'approved' | 'rejected' | 'deactivated';
export type VerificationStatus = 'pending' | 'verified' | 'rejected';
export type PermitStatus = 'none' | 'pending' | 'active' | 'renewal_due' | 'expired';
export type StallStatus = 'available' | 'occupied' | 'reserved' | 'maintenance' | 'unavailable';
export type FacilityType = 'toilet' | 'water' | 'parking' | 'waste' | 'streetlight' | 'drainage' | 'first_aid' | 'accessible_route';
export type FacilityStatus = 'operational' | 'needs_attention' | 'out_of_service';
export type ReportStatus = 'reported' | 'assigned' | 'in_progress' | 'resolved' | 'reopened' | 'rejected';
export type ReportCategory = 'broken_lighting' | 'water_shortage' | 'unclean_toilet' | 'waste_accumulation' | 'blocked_drainage' | 'damaged_walkway' | 'accessibility' | 'other';
export type Priority = 'low' | 'medium' | 'high';
export type FeeCategory = 'stall_fee' | 'market_rental' | 'parking' | 'event_space' | 'other_commercial';
export type ReconStatus = 'unmatched' | 'matched' | 'needs_review' | 'reversed';
export type ApprovalStatus = 'draft' | 'pending_approval' | 'approved' | 'rejected';
export type BookingStatus = 'pending' | 'accepted' | 'declined' | 'cancelled' | 'completed';
export type CultureCategory = 'Patachitra' | 'Dokra' | 'Terracotta' | 'Handloom' | 'Bamboo crafts' | 'Traditional food' | 'Cultural performances' | 'Artisan workshops' | 'Local guided experiences';
export const CULTURE_CATEGORIES: CultureCategory[] = ['Patachitra', 'Dokra', 'Terracotta', 'Handloom', 'Bamboo crafts', 'Traditional food', 'Cultural performances', 'Artisan workshops', 'Local guided experiences'];

export interface User { id: string; name: string; email: string; role: Role; vendorId?: string; active: boolean; lastLogin?: string; passwordHash?: string }
export interface Activity { at: string; by: string; action: string; remarks?: string }
export interface DocMeta { name: string; type: string; addedAt: string }

export interface Vendor {
  id: string; name: string; business: string; category: VendorCategory; stallId?: string; block?: string;
  applicationStatus: ApplicationStatus; verification: VerificationStatus; permitRef?: string; permitStatus: PermitStatus; permitExpiry?: string;
  contactMasked: string; contactHash: string; preferredZone?: string; products: string[]; description: string; schedule: string;
  listPublic: boolean; contactPublic: boolean; docs: DocMeta[]; history: Activity[]; createdAt: string; updatedAt: string;
  providerId?: string; deactivationReason?: string; synthetic: true;
}
export interface Stall { id: string; block: string; row: number; col: number; status: StallStatus; vendorId?: string; category?: VendorCategory; feeRef?: string; lastInspection?: string; note?: string }
export interface Facility { id: string; type: FacilityType; name: string; x: number; y: number; status: FacilityStatus; lastInspection: string; owner: string; accessible?: boolean }
export interface TimelineEntry { at: string; by: string; from: ReportStatus | null; to: ReportStatus; remarks?: string }
export interface Report {
  id: string; tracking: string; facilityId: string; category: ReportCategory; description: string; photo?: { name: string; size: number; dataUrl?: string }; reporterContact?: string; priority: Priority;
  status: ReportStatus; assignedTo?: string; createdAt: string; updatedAt: string; reporter: 'public' | 'vendor' | 'staff'; timeline: TimelineEntry[]; resolutionRemarks?: string;
}
export interface FeeSchedule { id: string; name: string; category: FeeCategory; applies: string; amount: number; unit: string; effective: string; expiry?: string; authRef: string; approval: ApprovalStatus; eligibleForAllocation: boolean }
export interface Receipt { id: string; category: FeeCategory; payerRef: string; vendorId?: string; amount: number; paymentRef: string; date: string; recon: ReconStatus; simulated: true; note?: string }
export interface Budget { id: string; label: string; fy: string; approved: number; authRef: string }
export interface Expense { id: string; budgetId: string; date: string; description: string; amount: number; facilityId?: string }
export interface Provider { id: string; name: string; craft: CultureCategory; story: string; history: string; materials: string; methods: string; significance: string; languages: string[]; consent: { profile: boolean; photo: boolean; audio: boolean }; approved: boolean; vendorId?: string; invited?: boolean }
export interface Experience { id: string; providerId: string; name: string; category: CultureCategory; description: string; location: string; durationMins: number; price?: number; languages: string[]; capacity: number; availableDates: string[]; requirements: string; approved: boolean }
export interface Booking { id: string; experienceId: string; visitorName: string; visitorContact: string; date: string; party: number; status: BookingStatus; note?: string; createdAt: string; history: Activity[] }
export interface EventItem { id: string; title: string; date: string; location: string; description: string }
export interface Notice { id: string; title: string; body: string; date: string }
export interface Grievance { id: string; vendorId: string; subject: string; body: string; status: 'open' | 'in_review' | 'closed'; createdAt: string; response?: string }
export interface AuditEntry { id: string; at: string; userId: string; userName: string; role: Role | 'system'; action: string; entity: string; entityId: string; detail?: string }
export interface Inspection { id: string; targetType: 'stall' | 'facility'; targetId: string; at: string; by: string; notes: string }
export interface Market { id: string; name: string; city: string; state: string; blocks: string[]; settings: { demoMode: boolean; currency: string; allocationEligibleCategories: FeeCategory[] } }
export interface OccupancyPoint { month: string; occupancy: number }
export interface Notification { id: string; at: string; text: string; link: string }

export const LABELS = {
  stall: { available: 'Available', occupied: 'Occupied', reserved: 'Reserved, pending authorisation', maintenance: 'Under maintenance', unavailable: 'Temporarily unavailable' } as Record<StallStatus, string>,
  report: { reported: 'Reported', assigned: 'Assigned', in_progress: 'In Progress', resolved: 'Resolved', reopened: 'Reopened', rejected: 'Rejected' } as Record<ReportStatus, string>,
  reportCategory: { broken_lighting: 'Broken lighting', water_shortage: 'Water shortage', unclean_toilet: 'Unclean toilet', waste_accumulation: 'Waste accumulation', blocked_drainage: 'Blocked drainage', damaged_walkway: 'Damaged walkway', accessibility: 'Accessibility problem', other: 'Other' } as Record<ReportCategory, string>,
  facility: { toilet: 'Public toilet', water: 'Drinking-water station', parking: 'Parking area', waste: 'Waste collection point', streetlight: 'Streetlight', drainage: 'Drainage point', first_aid: 'First-aid point', accessible_route: 'Accessible route' } as Record<FacilityType, string>,
  fee: { stall_fee: 'Stall fee', market_rental: 'Market rental', parking: 'Parking', event_space: 'Event-space booking', other_commercial: 'Other commercial' } as Record<FeeCategory, string>,
  recon: { unmatched: 'Unmatched', matched: 'Matched', needs_review: 'Needs review', reversed: 'Reversed' } as Record<ReconStatus, string>,
  application: { draft: 'Draft', submitted: 'Submitted', under_review: 'Under review', approved: 'Approved', rejected: 'Rejected', deactivated: 'Deactivated' } as Record<ApplicationStatus, string>,
  verification: { pending: 'Pending', verified: 'Verified', rejected: 'Rejected' } as Record<VerificationStatus, string>,
  permit: { none: 'No permit', pending: 'Pending', active: 'Active', renewal_due: 'Renewal due', expired: 'Expired' } as Record<PermitStatus, string>,
  booking: { pending: 'Pending', accepted: 'Accepted', declined: 'Declined', cancelled: 'Cancelled', completed: 'Completed' } as Record<BookingStatus, string>,
  approval: { draft: 'Draft', pending_approval: 'Pending approval', approved: 'Approved', rejected: 'Rejected' } as Record<ApprovalStatus, string>,
};
