import { ClientLogoFilter } from '../cmp/ClientLogos.jsx';
import { useId, useState } from 'react';
import { Check, RefreshCw, SlidersHorizontal, X, ZoomIn, ZoomOut } from 'lucide-react';
import useMotionDismiss from '../../hooks/useMotionDismiss';

export default function ClientLogoScaleModal({ name, src, initialScale = 100, onSave, onCancel }) {
    const [overlayRef, dismiss] = useMotionDismiss(onCancel);
    const headingId = useId();
    const filterId = useId();
    const [scale, setScale] = useState(initialScale);

    function stepScale(delta) {
        setScale(current => Math.min(160, Math.max(50, current + delta)));
    }

    return (
        <div
            ref={overlayRef}
            className="cmp-admin-overlay fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
            role="dialog"
            aria-modal="true"
            aria-labelledby={headingId}
            onClick={event => { if (event.target === event.currentTarget) dismiss(); }}
        >
            <div className="cmp-admin-dialog w-full max-w-3xl overflow-hidden rounded-2xl bg-white shadow-2xl">
                <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-4">
                    <div>
                        <h3 id={headingId} className="flex items-center gap-2 text-base font-bold text-cmp-navy">
                            <SlidersHorizontal size={18} aria-hidden="true" />
                            <span>Sesuaikan Ukuran &amp; Preview Logo</span>
                        </h3>
                        <p className="mt-1 text-xs text-slate-600">
                            Geser slider untuk mengatur besar kecilnya logo <strong>{name || 'klien'}</strong>. Tampilan akan otomatis terupdate di kedua simulasi di bawah.
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={dismiss}
                        aria-label="Tutup"
                        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100"
                    >
                        <X size={16} aria-hidden="true" />
                    </button>
                </div>

                <div className="space-y-5 p-6">
                    <ClientLogoFilter id={filterId} />
                    <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
                        <span className="text-xs font-bold text-cmp-navy">Atur Ukuran Logo:</span>
                        <div className="flex min-w-[200px] flex-1 items-center gap-2">
                            <button
                                type="button"
                                onClick={() => stepScale(-5)}
                                disabled={scale <= 50}
                                aria-label="Perkecil logo"
                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                            >
                                <ZoomOut size={15} aria-hidden="true" />
                            </button>
                            <input
                                type="range"
                                min={50}
                                max={160}
                                step={5}
                                value={scale}
                                onChange={event => setScale(Number(event.target.value))}
                                aria-label="Ukuran logo dalam persen"
                                className="w-full accent-cmp-blue"
                            />
                            <button
                                type="button"
                                onClick={() => stepScale(5)}
                                disabled={scale >= 160}
                                aria-label="Perbesar logo"
                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                            >
                                <ZoomIn size={15} aria-hidden="true" />
                            </button>
                        </div>
                        <span className="min-w-[44px] text-right text-xs font-bold tabular-nums text-cmp-navy">{scale}%</span>
                        <button
                            type="button"
                            onClick={() => setScale(100)}
                            disabled={scale === 100}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                        >
                            <RefreshCw size={13} aria-hidden="true" /> Reset
                        </button>
                    </div>

                    <div className="grid gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2">
                        <div className="space-y-2 text-center">
                            <p className="text-[11px] font-bold tracking-wider text-cmp-navy uppercase">1. Tampilan Normal (Monokrom)</p>
                            <div className="flex h-36 items-center justify-center overflow-hidden rounded-xl bg-[#0a2248] p-4">
                                <div className="flex h-20 w-44 items-center justify-center overflow-hidden rounded-[9px] border border-[#b6c9ec35] bg-[#12284d] px-3 py-2">
                                    {src ? (
                                        <img
                                            src={src}
                                            alt=""
                                            className="h-12 w-full object-contain"
                                            style={{ filter: `url("#${filterId}")`, transform: `scale(${scale / 100})` }}
                                        />
                                    ) : <span className="text-xs text-slate-300">Belum ada logo</span>}
                                </div>
                            </div>
                        </div>

                        <div className="space-y-2 text-center">
                            <p className="text-[11px] font-bold tracking-wider text-cmp-navy uppercase">2. Tampilan Hover (Berwarna)</p>
                            <div className="flex h-36 items-center justify-center overflow-hidden rounded-xl bg-[#0a2248] p-4">
                                <div className="flex h-20 w-44 items-center justify-center overflow-hidden rounded-[9px] border border-[#e2e9f4] bg-white px-3 py-2">
                                    {src ? (
                                        <img
                                            src={src}
                                            alt=""
                                            className="h-12 w-full object-contain mix-blend-multiply brightness-[1.04]"
                                            style={{ transform: `scale(${scale / 100})` }}
                                        />
                                    ) : <span className="text-xs text-slate-500">Belum ada logo</span>}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="flex items-center justify-end gap-2 border-t border-slate-200 bg-slate-50 px-6 py-3.5">
                    <button
                        type="button"
                        onClick={dismiss}
                        className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                    >
                        Batal
                    </button>
                    <button
                        type="button"
                        onClick={() => onSave(scale)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-cmp-blue px-4 py-2 text-xs font-semibold text-white hover:bg-cmp-navy"
                    >
                        <Check size={14} aria-hidden="true" /> Simpan Ukuran
                    </button>
                </div>
            </div>
        </div>
    );
}
