export * from '@shared/util';
export const cx = (...a: (string | false | null | undefined)[]) => a.filter(Boolean).join(' ');
export const humanize = (s: string) => s.replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase());
