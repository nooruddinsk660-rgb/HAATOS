import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Download, Printer } from 'lucide-react';
import { Modal } from './ui';

export function QR({ value, size = 168 }: { value: string; size?: number }) {
  const [src, setSrc] = useState('');
  useEffect(() => { let on = true; QRCode.toDataURL(value, { margin: 1, width: size * 3, color: { dark: '#19382F', light: '#FFFFFF' } }).then((s) => on && setSrc(s)); return () => { on = false; }; }, [value, size]);
  return src ? <img src={src} width={size} height={size} alt={`QR code for ${value}`} className="rounded border border-line bg-white p-1" /> : <div style={{ width: size, height: size }} className="animate-pulse rounded bg-line" />;
}
export function QRDialog({ open, onClose, title, subtitle, path, caption = 'Scan to report a problem' }: { open: boolean; onClose: () => void; title: string; subtitle?: string; path: string; caption?: string }) {
  const url = (typeof location !== 'undefined' ? location.origin : '') + path;
  const [png, setPng] = useState('');
  useEffect(() => { if (open) QRCode.toDataURL(url, { margin: 2, width: 900, color: { dark: '#19382F', light: '#FFFFFF' } }).then(setPng); }, [open, url]);
  return <Modal open={open} onClose={onClose} title="QR sign" footer={<><a className="btn-ghost" href={png} download={`${title.replace(/\W+/g, '-')}.png`}><Download className="h-4 w-4" />Download PNG</a><button className="btn-green" onClick={() => window.print()}><Printer className="h-4 w-4" />Print</button></>}>
    <div className="mx-auto flex max-w-xs flex-col items-center gap-3 rounded-xl border-2 border-forest p-5 text-center"><p className="font-serif text-lg font-semibold text-forest">{title}</p>{subtitle && <p className="text-sm text-muted">{subtitle}</p>}<QR value={url} size={200} /><p className="text-sm font-semibold">{caption}</p><p className="break-all text-[10px] text-muted">{url}</p></div>
    <p className="mt-3 text-xs text-muted">Each sign opens a public page for this asset. No account is needed.</p></Modal>;
}
