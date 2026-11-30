import type { FacilityType, StallStatus } from '@shared/types';
import { LABELS } from '@shared/types';

export const BLOCK_POS: Record<string, [number, number]> = { A: [60, 100], B: [365, 100], C: [670, 100], D: [60, 390], E: [365, 390], F: [670, 390] };
export const STALL_STYLE: Record<StallStatus, { fill: string; stroke: string; text: string }> = {
  available: { fill: '#FFFFFF', stroke: '#44785B', text: '#44785B' }, occupied: { fill: '#2F5C4D', stroke: '#24483B', text: '#FFFFFF' }, reserved: { fill: '#D2AD65', stroke: '#BD8C38', text: '#4A3A10' },
  maintenance: { fill: '#B96745', stroke: '#9A5236', text: '#FFFFFF' }, unavailable: { fill: '#B7B9B1', stroke: '#9A9C94', text: '#3C3F3B' },
};
const FAC: Record<FacilityType, { t: string; c: string }> = { toilet: { t: 'WC', c: '#24483B' }, water: { t: 'H₂O', c: '#3B6F8F' }, parking: { t: 'P', c: '#555B57' }, waste: { t: 'Bin', c: '#8A6A2E' }, streetlight: { t: 'L', c: '#BD8C38' }, drainage: { t: 'Dr', c: '#5C6B73' }, first_aid: { t: '+', c: '#B74E45' }, accessible_route: { t: 'Acc', c: '#44785B' } };
export const FACILITY_COLOR = (t: FacilityType) => FAC[t].c;
export interface PlanStall { id: string; block: string; row: number; col: number; status: StallStatus; vendorName?: string; business?: string }
export interface PlanFacility { id: string; type: FacilityType; name: string; x: number; y: number; status: string }

export function FloorPlan({ stalls, facilities = [], showFacilities = true, selected, onSelect, onFacility, dim, selectedFacility }: { stalls: PlanStall[]; facilities?: PlanFacility[]; showFacilities?: boolean; selected?: string | null; onSelect?: (id: string) => void; onFacility?: (id: string) => void; dim?: (s: PlanStall) => boolean; selectedFacility?: string | null }) {
  return <svg viewBox="0 0 1000 670" className="h-auto w-full select-none" role="group" aria-label="Illustrative market floor plan">
    <rect x="8" y="8" width="984" height="654" rx="18" fill="#F7F2E6" stroke="#E6E0D4" strokeWidth="2" />
    <g fill="#FFFFFF"><rect x="30" y="250" width="940" height="140" rx="6" /><rect x="330" y="60" width="35" height="500" /><rect x="635" y="60" width="35" height="500" /></g>
    <text x="500" y="26" textAnchor="middle" fontSize="13" fontWeight="600" fill="#777A72">▼ NORTH ENTRANCE</text><text x="500" y="658" textAnchor="middle" fontSize="13" fontWeight="600" fill="#777A72">▲ SOUTH ENTRANCE</text>
    <text x="500" y="338" textAnchor="middle" fontSize="12" fill="#B7B9B1" letterSpacing="4">MAIN WALKWAY</text>
    {Object.entries(BLOCK_POS).map(([b, [x, y]]) => <g key={b}><rect x={x - 6} y={y - 6} width="282" height="162" rx="8" fill="#EFE8D6" /><text x={x} y={y - 12} fontSize="13" fontWeight="700" fill="#24483B">Block {b}</text></g>)}
    {stalls.map((s) => { const [bx, by] = BLOCK_POS[s.block]!; const x = bx + (s.col - 1) * 45, y = by + (s.row - 1) * 37.5; const st = STALL_STYLE[s.status]; const sel = selected === s.id; const faded = dim?.(s);
      return <g key={s.id} role={onSelect ? 'button' : undefined} tabIndex={onSelect ? 0 : undefined} aria-label={`Stall ${s.id}, ${LABELS.stall[s.status]}${s.business ? ', ' + s.business : ''}`} opacity={faded ? 0.25 : 1} style={{ cursor: onSelect ? 'pointer' : 'default' }}
        onClick={() => onSelect?.(s.id)} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onSelect?.(s.id))}>
        <title>{`${s.id} · ${LABELS.stall[s.status]}${s.business ? ' · ' + s.business : ''}`}</title>
        <rect x={x + 1} y={y + 1} width="42" height="35" rx="4" fill={st.fill} stroke={sel ? '#B96745' : st.stroke} strokeWidth={sel ? 3.5 : 1.2} strokeDasharray={s.status === 'available' ? '3 2' : undefined} />
        <text x={x + 22} y={y + 23} textAnchor="middle" fontSize="10.5" fontWeight="600" fill={st.text}>{s.id.replace(/^[A-F]-/, '')}</text></g>; })}
    {showFacilities && facilities.map((f) => { const m = FAC[f.type]; const ring = f.status === 'out_of_service' ? '#B74E45' : f.status === 'needs_attention' ? '#BD8C38' : '#FFFFFF'; const sel = selectedFacility === f.id;
      return <g key={f.id} role={onFacility ? 'button' : undefined} tabIndex={onFacility ? 0 : undefined} aria-label={`${f.name}, ${f.status.replace('_', ' ')}`} style={{ cursor: onFacility ? 'pointer' : 'default' }} onClick={() => onFacility?.(f.id)} onKeyDown={(e) => e.key === 'Enter' && onFacility?.(f.id)}>
        <title>{f.name}</title><circle cx={f.x} cy={f.y} r={sel ? 17 : 14} fill={m.c} stroke={sel ? '#B96745' : ring} strokeWidth={sel ? 4 : 3} /><text x={f.x} y={f.y + 3.5} textAnchor="middle" fontSize={m.t.length > 2 ? 8.5 : 10} fontWeight="700" fill="#fff">{m.t}</text></g>; })}
  </svg>;
}
export function StallLegend({ counts }: { counts?: Partial<Record<StallStatus, number>> }) {
  return <ul className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs">{(Object.keys(STALL_STYLE) as StallStatus[]).map((k) => <li key={k} className="flex items-center gap-1.5"><span className="inline-block h-3.5 w-3.5 rounded-sm border" style={{ background: STALL_STYLE[k].fill, borderColor: STALL_STYLE[k].stroke, borderStyle: k === 'available' ? 'dashed' : 'solid' }} />{LABELS.stall[k]}{counts?.[k] !== undefined && <b className="text-muted">({counts[k]})</b>}</li>)}</ul>;
}
export function FacilityLegend() {
  return <ul className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs">{(Object.keys(FAC) as FacilityType[]).map((k) => <li key={k} className="flex items-center gap-1.5"><span className="flex h-5 w-5 items-center justify-center rounded-full text-[8px] font-bold text-white" style={{ background: FAC[k].c }}>{FAC[k].t}</span>{LABELS.facility[k]}</li>)}</ul>;
}
