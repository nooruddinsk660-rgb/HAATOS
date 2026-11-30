export function Logo({ light, small }: { light?: boolean; small?: boolean }) {
  return <span className="inline-flex items-center gap-2.5"><svg width={small ? 28 : 34} height={small ? 28 : 34} viewBox="0 0 96 96" aria-hidden><rect width="96" height="96" rx="20" fill={light ? '#F5F0E6' : '#24483B'} /><path d="M22 70V26h8v16h20V26h8v44h-8V50H30v20z" fill={light ? '#24483B' : '#F5F0E6'} /><rect x="62" y="60" width="16" height="6" rx="3" fill="#B96745" /></svg>
    <span className={`font-serif text-[1.2rem] font-bold tracking-wide ${light ? 'text-ivory' : 'text-forest'}`}>HAATOS</span></span>;
}
