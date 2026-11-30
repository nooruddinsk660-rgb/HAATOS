// Deterministic, clearly synthetic demonstration data. Nothing here describes a real market, vendor, receipt or government record.
import type { Booking, Budget, Expense, Experience, Facility, FacilityType, FeeCategory, FeeSchedule, Grievance, Inspection, Provider, Receipt, ReconStatus, Report, ReportCategory, ReportStatus, Stall, StallStatus, User, Vendor, VendorCategory, CultureCategory, PermitStatus, AuditEntry } from '@shared/types';
import { addDays, hashStr, maskContact, monthKey } from '@shared/util';
import type { Db } from '../core/store';

function rng(seed: number) { return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

const FIRST = ['Anita', 'Rakesh', 'Sabina', 'Tapan', 'Mina', 'Imran', 'Pushpa', 'Dilip', 'Rekha', 'Kabir', 'Suman', 'Nasima', 'Biswajit', 'Lakshmi', 'Joydeep', 'Farida', 'Gopal', 'Shilpa', 'Arup', 'Jahanara', 'Bikash', 'Champa', 'Sanjay', 'Rukhsana', 'Manas', 'Parul', 'Debu', 'Salma', 'Ratan', 'Kajal'];
const LAST = ['Mondal', 'Das', 'Khatun', 'Bera', 'Sarkar', 'Gazi', 'Halder', 'Sheikh', 'Pramanik', 'Naskar', 'Mallick', 'Ghosh', 'Mistry', 'Laskar', 'Molla', 'Biswas', 'Roy', 'Dey', 'Pal', 'Barman'];
const BIZ: Record<VendorCategory, string[]> = {
  Vegetables: ['Fresh Greens', 'Daily Sabzi', 'Green Basket', 'Krishi Fresh'], Fruits: ['Fruit Corner', 'Seasonal Fruits', 'Orchard Stall'], Groceries: ['Daily Needs Store', 'Annapurna Provisions', 'Spice and Grain'],
  'Clothing and Handloom': ['Tant Handloom', 'Saree Ghar', 'Everyday Fabrics'], 'Food and Snacks': ['Jhal Muri Corner', 'Pitha Ghar', 'Sweet Bengal', 'Tea and Snacks'], Handicrafts: ['Bamboo Works', 'Craft Corner', 'Hand-made Home'],
  'Terracotta and Pottery': ['Mati Pottery', 'Terracotta Studio'], 'Fish and Meat': ['River Fresh Fish', 'Daily Catch'], Flowers: ['Phool Ghar', 'Garland Corner'], 'Household Goods': ['Home Needs', 'Utensil House', 'Daily Household'],
};
const PRODUCTS: Record<VendorCategory, string[]> = {
  Vegetables: ['Potato', 'Tomato', 'Brinjal', 'Spinach', 'Pumpkin', 'Okra'], Fruits: ['Banana', 'Guava', 'Papaya', 'Mango', 'Lemon'], Groceries: ['Rice', 'Lentils', 'Mustard oil', 'Spices', 'Flour'],
  'Clothing and Handloom': ['Cotton saree', 'Gamchha', 'Kurta fabric', 'Dupatta'], 'Food and Snacks': ['Jhal muri', 'Singara', 'Pitha', 'Sweets', 'Tea'], Handicrafts: ['Bamboo baskets', 'Jute bags', 'Wall hangings', 'Cane stools'],
  'Terracotta and Pottery': ['Clay pots', 'Diyas', 'Terracotta toys', 'Planters'], 'Fish and Meat': ['Rohu', 'Katla', 'Hilsa (seasonal)', 'Chicken'], Flowers: ['Marigold', 'Jasmine', 'Rose', 'Garlands'], 'Household Goods': ['Steel utensils', 'Brooms', 'Buckets', 'Plastic ware'],
};
const BLOCK_CATS: Record<string, VendorCategory[]> = {
  A: ['Vegetables', 'Fruits'], B: ['Groceries', 'Fish and Meat', 'Vegetables'], C: ['Clothing and Handloom'], D: ['Food and Snacks', 'Flowers'], E: ['Handicrafts', 'Terracotta and Pottery'], F: ['Household Goods', 'Groceries'],
};
const SCHEDULES = ['Daily, 7:00 am – 8:00 pm', 'Daily, 6:00 am – 2:00 pm', 'Closed Mondays, 8:00 am – 8:00 pm', 'Daily, 9:00 am – 9:00 pm'];

export function createSeed(now: Date): Db {
  const r = rng(20260);
  const pick = <T,>(a: readonly T[]) => a[Math.floor(r() * a.length)]!;
  const iso = (d: Date) => d.toISOString();
  const counters: Record<string, number> = {};
  const nextId = (p: string, w = 4) => `${p}-${String((counters[p] = (counters[p] ?? 0) + 1)).padStart(w, '0')}`;

  // ---------- users ----------
  const users: User[] = [
    { id: 'U-ADMIN', name: 'Administrator (demo)', email: 'admin@haatos.demo', role: 'admin', active: true },
    { id: 'U-SUP1', name: 'Supervisor A (demo)', email: 'supervisor@haatos.demo', role: 'supervisor', active: true },
    { id: 'U-SUP2', name: 'Supervisor B (demo)', email: 'supervisor2@haatos.demo', role: 'supervisor', active: true },
  ];

  // ---------- stalls (6 blocks x 4 rows x 6 cols = 144) ----------
  const blocks = ['A', 'B', 'C', 'D', 'E', 'F'];
  const stalls: Stall[] = [];
  for (const b of blocks) for (let row = 1; row <= 4; row++) for (let col = 1; col <= 6; col++) stalls.push({ id: `${b}-${String((row - 1) * 6 + col).padStart(2, '0')}`, block: b, row, col, status: 'occupied' });
  const idxs = stalls.map((_, i) => i).sort(() => r() - 0.5);
  const nonOcc: [StallStatus, number][] = [['available', 6], ['reserved', 6], ['maintenance', 4], ['unavailable', 3]];
  let k = 0; for (const [st, n] of nonOcc) for (let i = 0; i < n; i++) stalls[idxs[k++]!]!.status = st;

  // ---------- vendors ----------
  const vendors: Vendor[] = [];
  const mkVendor = (stall: Stall | undefined, status: Vendor['applicationStatus'], created: Date): Vendor => {
    const cat = stall ? pick(BLOCK_CATS[stall.block]!) : pick(Object.keys(BIZ) as VendorCategory[]);
    const name = `${pick(FIRST)} ${pick(LAST)}`; const id = nextId('V');
    const contact = '90000' + String(Math.floor(r() * 90000) + 10000);
    const approved = status === 'approved';
    let permit: PermitStatus = 'none'; if (approved) { const x = r(); permit = x < 0.1 ? 'renewal_due' : x < 0.115 ? 'expired' : 'active'; } else if (status === 'submitted' || status === 'under_review') permit = 'pending';
    const permitExpiry = approved ? iso(addDays(now, permit === 'renewal_due' ? 20 : permit === 'expired' ? -12 : 120 + Math.floor(r() * 240))) : undefined;
    const prods = [...PRODUCTS[cat]].sort(() => r() - 0.5).slice(0, 3 + Math.floor(r() * 2));
    const v: Vendor = {
      id, name, business: `${pick(BIZ[cat])} ${stall ? stall.id : ''}`.trim(), category: cat, stallId: stall?.id, block: stall?.block, applicationStatus: status,
      verification: approved ? 'verified' : status === 'rejected' ? 'rejected' : 'pending', permitRef: approved || permit === 'pending' ? `PRM-DEMO-${id.slice(2)}` : undefined, permitStatus: permit, permitExpiry,
      contactMasked: maskContact(contact), contactHash: hashStr(contact), preferredZone: stall?.block ?? 'any', products: prods, description: `${cat} vendor. Synthetic demonstration record.`, schedule: pick(SCHEDULES),
      listPublic: r() < 0.85, contactPublic: false, docs: approved ? [{ name: 'Trade licence (synthetic placeholder)', type: 'metadata', addedAt: iso(created) }] : [],
      history: [{ at: iso(created), by: 'Seed', action: 'Record created (synthetic)' }], createdAt: iso(created), updatedAt: iso(created), synthetic: true,
    };
    if (approved) v.history.push({ at: iso(addDays(created, 3)), by: 'Administrator (demo)', action: 'Application approved' });
    vendors.push(v); return v;
  };
  const occupied = stalls.filter((s) => s.status === 'occupied');
  occupied.forEach((s) => { const v = mkVendor(s, 'approved', addDays(now, -Math.floor(r() * 600) - 30)); s.vendorId = v.id; s.category = v.category; s.feeRef = 'FEE-STD-2026'; s.lastInspection = iso(addDays(now, -Math.floor(r() * 60))); });
  const reserved = stalls.filter((s) => s.status === 'reserved');
  (['under_review', 'under_review', 'submitted'] as const).forEach((st, i) => { const s = reserved[i]; const v = mkVendor(s, st, addDays(now, -(5 + i * 3))); if (s) { s.vendorId = v.id; s.category = v.category; } });
  mkVendor(undefined, 'draft', addDays(now, -2)); mkVendor(undefined, 'draft', addDays(now, -1)); mkVendor(undefined, 'rejected', addDays(now, -40));
  stalls.forEach((s) => { s.lastInspection ??= iso(addDays(now, -Math.floor(r() * 90))); });
  stalls.filter((s) => s.status === 'maintenance').forEach((s) => (s.note = 'Roof repair pending (demo)'));

  // vendor login accounts (first three approved vendors)
  vendors.filter((v) => v.applicationStatus === 'approved').slice(0, 3).forEach((v, i) => users.push({ id: `U-V${i + 1}`, name: v.name, email: `vendor${i + 1}@haatos.demo`, role: 'vendor', vendorId: v.id, active: true }));

  // ---------- facilities (illustrative plan, 1000 x 640 canvas) ----------
  const fac: Facility[] = []; const mk = (type: FacilityType, n: number, base: string, pts: [number, number][], owner: string) => pts.slice(0, n).forEach((p, i) => fac.push({ id: `${base}-${String(i + 1).padStart(2, '0')}`, type, name: `${({ toilet: 'Public toilet', water: 'Drinking-water station', parking: 'Parking area', waste: 'Waste collection point', streetlight: 'Streetlight', drainage: 'Drainage point', first_aid: 'First-aid point', accessible_route: 'Accessible route' } as any)[type]} ${i + 1}`, x: p[0], y: p[1], status: 'operational', lastInspection: iso(addDays(now, -Math.floor(r() * 30))), owner, accessible: type === 'toilet' || type === 'accessible_route' ? i === 0 : undefined }));
  mk('toilet', 4, 'FAC-T', [[40, 50], [960, 50], [40, 590], [960, 590]], 'Sanitation team');
  mk('water', 5, 'FAC-W', [[500, 55], [200, 320], [800, 320], [500, 590], [347, 175]], 'Water works');
  mk('parking', 3, 'FAC-P', [[30, 320], [970, 320], [500, 620]], 'Traffic and parking cell');
  mk('waste', 5, 'FAC-B', [[250, 55], [750, 55], [250, 590], [750, 590], [500, 320]], 'Solid waste team');
  mk('streetlight', 8, 'FAC-L', [[347, 120], [652, 120], [347, 470], [652, 470], [347, 320], [652, 320], [150, 320], [850, 320]], 'Electrical team');
  mk('drainage', 3, 'FAC-D', [[200, 262], [800, 378], [500, 560]], 'Drainage team');
  mk('first_aid', 1, 'FAC-F', [[420, 320]], 'Health liaison');
  mk('accessible_route', 2, 'FAC-R', [[275, 320], [725, 320]], 'Engineering team');

  // ---------- reports (6 currently open) ----------
  const reports: Report[] = []; const cats: Record<FacilityType, ReportCategory[]> = { toilet: ['unclean_toilet', 'water_shortage'], water: ['water_shortage'], parking: ['damaged_walkway', 'other'], waste: ['waste_accumulation'], streetlight: ['broken_lighting'], drainage: ['blocked_drainage'], first_aid: ['other'], accessible_route: ['accessibility', 'damaged_walkway'] };
  const staff = ['Supervisor A (demo)', 'Supervisor B (demo)', 'Electrical team', 'Sanitation team', 'Drainage team'];
  const openPlan: ReportStatus[] = ['reported', 'reported', 'assigned', 'assigned', 'in_progress', 'in_progress'];
  for (let i = 0; i < 46; i++) {
    const f = pick(fac); const created = addDays(now, -(i < 6 ? Math.floor(r() * 5) + 1 : Math.floor(r() * 120) + 4)); const open = i < 6;
    const status: ReportStatus = open ? openPlan[i]! : i % 23 === 0 ? 'rejected' : 'resolved'; const c = pick(cats[f.type]);
    const id = nextId('RPT'); const tracking = `HT-${String(100000 + Math.floor(r() * 899999))}`;
    const tl: Report['timeline'] = [{ at: iso(created), by: 'Public visitor', from: null, to: 'reported', remarks: 'Report submitted via QR code (synthetic)' }];
    let assigned: string | undefined;
    if (status !== 'reported') { assigned = pick(staff); tl.push({ at: iso(addDays(created, 0.2)), by: 'Supervisor A (demo)', from: 'reported', to: status === 'rejected' ? 'rejected' : 'assigned', remarks: status === 'rejected' ? 'Duplicate of an existing report' : `Assigned to ${assigned}` }); }
    if (status === 'in_progress') tl.push({ at: iso(addDays(created, 0.6)), by: assigned!, from: 'assigned', to: 'in_progress', remarks: 'Work started' });
    if (status === 'resolved') { tl.push({ at: iso(addDays(created, 0.6)), by: assigned!, from: 'assigned', to: 'in_progress', remarks: 'Work started' }, { at: iso(addDays(created, 1 + r() * 3)), by: assigned!, from: 'in_progress', to: 'resolved', remarks: 'Issue fixed and checked on site' }); }
    reports.push({ id, tracking, facilityId: f.id, category: c, description: `Demonstration report: ${c.replace('_', ' ')} at ${f.name}.`, priority: pick(['low', 'medium', 'medium', 'high'] as const), status, assignedTo: assigned, createdAt: iso(created), updatedAt: tl[tl.length - 1]!.at, reporter: 'public', timeline: tl, resolutionRemarks: status === 'resolved' ? 'Issue fixed and checked on site' : undefined });
  }
  reports.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const openByFac = new Set(reports.filter((x) => ['reported', 'assigned', 'in_progress', 'reopened'].includes(x.status)).map((x) => x.facilityId));
  fac.forEach((f) => { if (openByFac.has(f.id)) f.status = 'needs_attention'; });

  // ---------- fee schedules (illustrative amounts, not real fees) ----------
  const fees: FeeSchedule[] = [
    { id: nextId('FEE'), name: 'Monthly stall fee — standard block', category: 'stall_fee', applies: 'Blocks A–D', amount: 600, unit: 'per month', effective: iso(addDays(now, -300)), authRef: 'DEMO-ORDER-2026-014', approval: 'approved', eligibleForAllocation: true },
    { id: nextId('FEE'), name: 'Monthly stall fee — craft block', category: 'stall_fee', applies: 'Blocks E–F', amount: 450, unit: 'per month', effective: iso(addDays(now, -300)), authRef: 'DEMO-ORDER-2026-014', approval: 'approved', eligibleForAllocation: true },
    { id: nextId('FEE'), name: 'Market hall rental', category: 'market_rental', applies: 'Community hall', amount: 2500, unit: 'per day', effective: iso(addDays(now, -200)), authRef: 'DEMO-ORDER-2026-021', approval: 'approved', eligibleForAllocation: true },
    { id: nextId('FEE'), name: 'Parking — two-wheeler', category: 'parking', applies: 'Parking areas', amount: 10, unit: 'per entry', effective: iso(addDays(now, -150)), authRef: 'DEMO-ORDER-2026-033', approval: 'approved', eligibleForAllocation: false },
    { id: nextId('FEE'), name: 'Event-space booking', category: 'event_space', applies: 'Open court', amount: 1800, unit: 'per day', effective: iso(addDays(now, -150)), authRef: 'DEMO-ORDER-2026-033', approval: 'approved', eligibleForAllocation: true },
    { id: nextId('FEE'), name: 'Festival temporary stall', category: 'other_commercial', applies: 'Festival stalls', amount: 350, unit: 'per day', effective: iso(addDays(now, 10)), authRef: 'DEMO-PROPOSAL-2026-040', approval: 'pending_approval', eligibleForAllocation: false },
    { id: nextId('FEE'), name: 'Cultural workshop space', category: 'other_commercial', applies: 'Cultural corner', amount: 300, unit: 'per session', effective: iso(addDays(now, 30)), authRef: 'DEMO-DRAFT-2026-041', approval: 'draft', eligibleForAllocation: false },
  ];

  // ---------- receipts (simulated) ----------
  const receipts: Receipt[] = []; const vend = vendors.filter((v) => v.applicationStatus === 'approved');
  for (let m = 5; m >= 0; m--) {
    const base = new Date(now.getFullYear(), now.getMonth() - m, 1);
    for (const v of vend) {
      if (m >= 1 ? r() > 0.93 : r() > Math.min(0.92, now.getDate() / 30)) continue;   // most vendors have a recorded payment each month; the current month is still filling
      const day = Math.min(27, 2 + Math.floor(r() * 24)); const date = new Date(base.getFullYear(), base.getMonth(), day, 11);
      if (date > now) continue;
      const amt = BLOCK_CATS['E']!.includes(v.category) || v.block === 'F' ? 450 : 600;
      const x = r(); const recon: ReconStatus = m >= 2 ? (x < 0.97 ? 'matched' : x < 0.99 ? 'needs_review' : 'reversed') : m === 1 ? (x < 0.8 ? 'matched' : x < 0.92 ? 'unmatched' : 'needs_review') : (x < 0.45 ? 'matched' : x < 0.9 ? 'unmatched' : 'needs_review');
      receipts.push({ id: nextId('RCP-DEMO'), category: 'stall_fee', payerRef: v.id, vendorId: v.id, amount: amt, paymentRef: `SIM-${100000 + Math.floor(r() * 899999)}`, date: iso(date), recon, simulated: true });
    }
    const extra: [FeeCategory, string, number, number][] = [['market_rental', 'Hall booking (demo)', 2500, 3], ['parking', 'Parking operator (demo)', 3800, 4], ['event_space', 'Event organiser (demo)', 1800, 2]];
    for (const [cat, payer, amt, n] of extra) for (let i = 0; i < n; i++) { const date = new Date(base.getFullYear(), base.getMonth(), 3 + i * 7, 12); if (date > now) continue; receipts.push({ id: nextId('RCP-DEMO'), category: cat, payerRef: payer, amount: cat === 'parking' ? amt + Math.floor(r() * 900) : amt, paymentRef: `SIM-${100000 + Math.floor(r() * 899999)}`, date: iso(date), recon: m >= 1 ? 'matched' : r() < 0.5 ? 'matched' : 'unmatched', simulated: true }); }
  }
  receipts.sort((a, b) => b.date.localeCompare(a.date));

  // ---------- maintenance budget ledger ----------
  const budgets: Budget[] = [{ id: 'BUD-0001', label: 'Market maintenance allocation (proposed)', fy: '2026-27', approved: 320000, authRef: 'DEMO-BUDGET-2026-07' }];
  const expenses: Expense[] = []; const things = ['Streetlight repair', 'Drain cleaning', 'Water-point repair', 'Toilet maintenance', 'Walkway patching', 'Waste bin replacement'];
  for (let i = 0; i < 12; i++) expenses.push({ id: nextId('EXP'), budgetId: 'BUD-0001', date: iso(addDays(now, -Math.floor(r() * 150))), description: pick(things), amount: 4000 + Math.floor(r() * 16000), facilityId: pick(fac).id });

  // ---------- culture ----------
  const mkProvider = (name: string, craft: CultureCategory, story: string, history: string, materials: string, methods: string, significance: string, langs: string[], approved = true, consent = { profile: true, photo: true, audio: false }): Provider => ({ id: nextId('PRV', 3), name, craft, story, history, materials, methods, significance, languages: langs, consent, approved });
  const PL = 'Placeholder text. To be written or approved by the artisan before publication.';
  const providers: Provider[] = [
    mkProvider('Artisan Profile P1 (synthetic)', 'Patachitra', 'Paints narrative scenes on scrolls.', 'Patachitra is a scroll-painting tradition from Bengal.', 'Natural colours, cloth or paper', 'Hand-painted scrolls, often performed with song', PL, ['Bengali', 'English']),
    mkProvider('Artisan Profile P2 (synthetic)', 'Dokra', 'Works with metal casting.', 'Dokra is a metal-casting craft practised in parts of West Bengal.', 'Brass and beeswax', 'Lost-wax casting', PL, ['Bengali', 'Hindi']),
    mkProvider('Artisan Profile P3 (synthetic)', 'Terracotta', 'Shapes clay on the wheel.', 'Clay craft is a long-standing market staple in Bengal.', 'Local clay', 'Wheel throwing and firing', PL, ['Bengali', 'English'], true, { profile: true, photo: true, audio: true }),
    mkProvider('Artisan Profile P4 (synthetic)', 'Handloom', 'Weaves cotton fabrics.', 'Handloom weaving is widely practised across Bengal.', 'Cotton yarn', 'Hand-operated looms', PL, ['Bengali', 'Hindi']),
    mkProvider('Artisan Profile P5 (synthetic)', 'Bamboo crafts', 'Makes baskets and everyday items.', 'Bamboo and cane work serves everyday household needs.', 'Bamboo, cane', 'Splitting and weaving', PL, ['Bengali']),
    mkProvider('Cook Profile P6 (synthetic)', 'Traditional food', 'Prepares seasonal snacks.', 'Seasonal snacks are a part of local food culture.', 'Rice, jaggery, coconut', 'Home-style preparation', PL, ['Bengali', 'English']),
    mkProvider('Performer Profile P7 (synthetic)', 'Cultural performances', 'Performs folk songs.', 'Folk song performances are common at community gatherings.', 'Voice and instruments', 'Live performance', PL, ['Bengali', 'Hindi'], true, { profile: true, photo: false, audio: true }),
    mkProvider('Guide Profile P8 (synthetic)', 'Local guided experiences', 'Leads market walks.', 'A guided walk introduces visitors to market life.', 'None', 'Guided walking tour', PL, ['Bengali', 'English', 'Hindi']),
    mkProvider('Artisan Profile P9 (synthetic)', 'Artisan workshops', 'New provider, awaiting approval.', PL, 'Mixed', 'Hands-on session', PL, ['Bengali'], false, { profile: false, photo: false, audio: false }),
  ];
  const craftVendor = (c: VendorCategory) => vend.find((v) => v.category === c && !v.providerId);
  ([[0, 'Handicrafts'], [1, 'Handicrafts'], [2, 'Terracotta and Pottery'], [3, 'Clothing and Handloom'], [4, 'Handicrafts'], [5, 'Food and Snacks']] as const).forEach(([i, c]) => { const v = craftVendor(c); if (v) { v.providerId = providers[i]!.id; providers[i]!.vendorId = v.id; } });
  const dates = (n: number) => Array.from({ length: n }, (_, i) => iso(addDays(now, 3 + i * 5)));
  const exp = (pi: number, name: string, desc: string, mins: number, price: number | undefined, cap: number, loc = 'Cultural corner, Block E'): Experience => ({ id: nextId('EXP-C', 3), providerId: providers[pi]!.id, name, category: providers[pi]!.craft, description: desc, location: loc, durationMins: mins, price, languages: providers[pi]!.languages, capacity: cap, availableDates: dates(5), requirements: 'Comfortable footwear. Photography only with the host’s permission.', approved: true });
  const experiences: Experience[] = [
    exp(0, 'Patachitra scroll painting demonstration', 'Watch a scroll painting being made and hear how stories are told through the scroll.', 45, 150, 12), exp(0, 'Patachitra story session', 'A short storytelling session with a scroll.', 30, undefined, 20),
    exp(1, 'Dokra casting walkthrough', 'See how a metal figure is cast using the lost-wax method.', 60, 200, 10), exp(2, 'Hands-on clay workshop', 'Try shaping a small pot on the wheel with guidance.', 75, 250, 8, 'Pottery stall, Block E'),
    exp(3, 'Handloom weaving demonstration', 'Learn how cotton fabric is woven on a hand-operated loom.', 40, 120, 12, 'Handloom stalls, Block C'), exp(4, 'Bamboo basket-making session', 'Make a small basket with a bamboo craftsperson.', 60, 180, 10),
    exp(5, 'Local snack tasting trail', 'A guided tasting of seasonal snacks from market vendors.', 50, 220, 10, 'Food lane, Block D'), exp(6, 'Folk song evening', 'An evening of folk songs in the market square.', 60, undefined, 40, 'Market square'),
    exp(7, 'Morning market walk', 'A guided walk through the market with stories about each section.', 90, 200, 15, 'Main entrance'),
    { ...exp(8, 'Open craft workshop (draft)', 'Awaiting approval.', 60, undefined, 10), approved: false },
  ];
  // deliberately uneven bookings so the participation dashboard has something to show
  const bookings: Booking[] = []; const weights = [8, 3, 5, 3, 2, 3, 1, 1, 2];
  const bstat: Booking['status'][] = ['pending', 'accepted', 'accepted', 'completed', 'completed', 'declined', 'cancelled'];
  experiences.slice(0, 9).forEach((e, i) => { for (let j = 0; j < weights[i]!; j++) { const st = pick(bstat); const created = addDays(now, -Math.floor(r() * 60)); bookings.push({ id: nextId('BKG'), experienceId: e.id, visitorName: `Visitor ${bookings.length + 1} (synthetic)`, visitorContact: 'visitor@example.invalid', date: iso(addDays(created, st === 'completed' ? 5 : 20)), party: 1 + Math.floor(r() * 4), status: st, createdAt: iso(created), history: [{ at: iso(created), by: 'Visitor', action: 'Booking requested' }] }); } });
  const events = [
    { id: 'EVT-001', title: 'Weekend craft fair (illustrative)', date: iso(addDays(now, 6)), location: 'Market square', description: 'Local craft vendors showcase their work.' },
    { id: 'EVT-002', title: 'Seasonal fruit week (illustrative)', date: iso(addDays(now, 14)), location: 'Block A', description: 'Seasonal fruit vendors with tasting.' },
    { id: 'EVT-003', title: 'Folk song evening (illustrative)', date: iso(addDays(now, 20)), location: 'Market square', description: 'An evening of folk songs.' },
    { id: 'EVT-004', title: 'Handloom day (illustrative)', date: iso(addDays(now, 33)), location: 'Block C', description: 'Handloom demonstrations and talks.' },
  ];
  const notices = [
    { id: 'NTC-001', title: 'Drainage cleaning near Block B', body: 'Cleaning work will be carried out early morning. Please use the alternate walkway.', date: iso(addDays(now, -2)) },
    { id: 'NTC-002', title: 'Public toilets: new cleaning schedule', body: 'Facilities are cleaned on a revised schedule. Report any problem using the QR sign.', date: iso(addDays(now, -6)) },
    { id: 'NTC-003', title: 'Renewal reminders', body: 'Vendors with permits due for renewal will see a reminder in their portal.', date: iso(addDays(now, -9)) },
    { id: 'NTC-004', title: 'About this demonstration', body: 'This is an illustrative prototype. All records are synthetic and not an official government system.', date: iso(addDays(now, -30)) },
  ];
  const grievances: Grievance[] = [{ id: 'GRV-0001', vendorId: users.find((u) => u.id === 'U-V1')!.vendorId!, subject: 'Stall roof leaking (demo)', body: 'Water drips near the front of the stall during rain.', status: 'in_review', createdAt: iso(addDays(now, -4)) }];

  // ---------- occupancy history: snapshots for earlier months, live value is computed ----------
  const occupancy = Array.from({ length: 11 }, (_, i) => ({ month: monthKey(new Date(now.getFullYear(), now.getMonth() - (11 - i), 1)), occupancy: Math.round(72 + i * 1.4 + (r() - 0.5) * 2) }));

  const inspections: Inspection[] = [];
  const auditSeed: AuditEntry[] = ['Vendor approved', 'Fee schedule approved', 'Stall allocated', 'Report resolved', 'Receipt reconciled'].map((a, i) => ({ id: `AUD-S${i}`, at: iso(addDays(now, -i - 1)), userId: 'U-ADMIN', userName: 'Administrator (demo)', role: 'admin', action: a, entity: 'seed', entityId: '-', detail: 'Seeded history' }));
  const notifications = reports.filter((x) => x.status === 'reported').slice(0, 3).map((x, i) => ({ id: `N-${i}`, at: x.createdAt, text: `New report ${x.tracking}: ${x.category.replace('_', ' ')}`, link: `/admin/reports/${x.id}` }));

  return {
    market: { id: 'MKT-MHT-01', name: 'Maheshtala Municipal Market (illustrative)', city: 'Maheshtala', state: 'West Bengal', blocks, settings: { demoMode: true, currency: 'INR', allocationEligibleCategories: ['stall_fee', 'market_rental', 'event_space'] } },
    users, vendors, stalls, facilities: fac, reports, fees, receipts, budgets, expenses, providers, experiences, bookings, events, notices, grievances, audit: auditSeed, inspections, occupancy, notifications,
    counters: { ...counters, AUD: 100 },
  };
}
