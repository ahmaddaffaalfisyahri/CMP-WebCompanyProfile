import { useState } from 'react';
import { ChevronLeft, ChevronRight, Plus, SlidersHorizontal, Trash2 } from 'lucide-react';
import { ClientLogoPanel } from '../cmp/ClientLogos.jsx';
import ClientLogoScaleModal from './ClientLogoScaleModal.jsx';
import { imageUrl } from '../../utils/api.js';
import { clientPlacements, maxClientLogos, originalClientLogo, websiteSections } from '../../utils/websiteContent.js';

const inputClass = 'w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-2 focus:outline-cmp-blue';
const iconButton = 'inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-cmp-navy hover:bg-cmp-blue-soft disabled:opacity-35';
const clientTextFields = websiteSections.find(section => section.id === 'clients').groups[0].fields;

export default function ClientLogoSettings({ value, onChange, text, onTextChange, onRemove, photos, pending, photoField }) {
    const { enabled, placement, items, linkStatistics = true } = value;
    const previewPhotos = { ...photos, ...Object.fromEntries(Object.entries(pending).map(([slot, { preview }]) => [slot, preview])) };
    const [scalingId, setScalingId] = useState(null);
    const scalingItem = scalingId ? items.find(item => item.id === scalingId) : null;

    function moveLogo(index, offset) {
        const ordered = [...items];
        const [item] = ordered.splice(index, 1);
        ordered.splice(index + offset, 0, item);
        onChange({ ...value, items: ordered });
    }

    function addLogo() {
        const id = `logo-${crypto.randomUUID().replaceAll('-', '')}`;
        onChange({ ...value, items: [...items, { id, name: '' }] });
    }

    function removeLogo(id) {
        onRemove(id);
        onChange({ ...value, items: items.filter(item => item.id !== id) });
    }

    return (
        <section className="space-y-5" aria-label="Pengaturan logo klien">
            <div className="grid gap-4 sm:grid-cols-2">
                <label className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-slate-200 p-3">
                    <span className="text-sm font-bold text-slate-800">Tampilkan Our Clients</span>
                    <span className="relative shrink-0">
                        <input type="checkbox" role="switch" className="peer sr-only" checked={enabled}
                            onChange={event => onChange({ ...value, enabled: event.target.checked })} />
                        <span aria-hidden="true" className="block h-6 w-11 rounded-full bg-slate-500 transition-colors after:absolute after:left-1 after:top-1 after:h-4 after:w-4 after:rounded-full after:bg-white after:transition-transform peer-checked:bg-cmp-blue peer-checked:after:translate-x-5 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-cmp-blue" />
                    </span>
                </label>
                <label className="space-y-1 text-sm font-bold text-slate-800">
                    <span>Letak section</span>
                    <select className={inputClass} value={placement} onChange={event => onChange({ ...value, placement: event.target.value })}>
                        {Object.entries(clientPlacements).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
                    </select>
                </label>
            </div>

            <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-slate-200 p-3">
                <input
                    type="checkbox"
                    className="mt-1 accent-cmp-blue"
                    checked={linkStatistics}
                    onChange={event => onChange({ ...value, linkStatistics: event.target.checked })}
                />
                <span>
                    <span className="block text-sm font-bold text-slate-800">Hubungkan Statistics Bar dengan Our Clients</span>
                    <span className="block text-xs text-slate-600">Statistics Bar ikut disembunyikan saat Our Clients dimatikan atau semua logo dihapus.</span>
                </span>
            </label>

            <div className="grid gap-3 sm:grid-cols-2">
                {clientTextFields.map(({ name, label, maxLength, rows }) => {
                    const attributes = { className: inputClass, maxLength, required: true, value: text[name], onChange: event => onTextChange(name, event.target.value) };
                    return <label key={name} className={`block space-y-1 text-sm font-bold text-slate-800 ${rows ? 'sm:col-span-2' : ''}`}>
                        <span>{label}</span>
                        {rows ? <textarea {...attributes} rows={rows} /> : <input {...attributes} type="text" />}
                    </label>;
                })}
            </div>

            <section className="rounded-xl border border-slate-200 bg-slate-50 p-3" aria-label="Pratinjau urutan logo">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <h4 className="text-sm font-bold text-slate-900">Pratinjau urutan logo</h4>
                    <span className="text-xs text-slate-600">{enabled ? clientPlacements[placement] : 'Section disembunyikan'}</span>
                </div>
                <ClientLogoPanel title={text.clientsTitle.trim() || 'Our Clients'} description={text.clientsDescription.trim()} items={items} photos={previewPhotos} preview />
            </section>

            <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                    <h4 className="text-sm font-bold text-slate-900">Logo klien <span className="font-normal text-slate-600">({items.length}/{maxClientLogos})</span></h4>
                    <p className="mt-1 text-xs text-slate-600">Gunakan panah untuk mengurutkan kartu dari kiri ke kanan, lalu ke baris berikutnya.</p>
                </div>
                <button type="button" onClick={addLogo} disabled={items.length >= maxClientLogos} className="inline-flex items-center gap-2 rounded-lg bg-cmp-blue px-3 py-2 text-sm font-semibold text-white hover:bg-cmp-navy disabled:opacity-50">
                    <Plus size={16} aria-hidden="true" /> Tambah Logo
                </button>
            </div>
            <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {items.map(({ id, name, scale }, index) => {
                    const currentScale = scale ?? 100;
                    const src = imageUrl(previewPhotos[`client_${id}`]) || originalClientLogo(id);
                    return (
                    <li key={id} className="min-w-0 space-y-2 rounded-xl border border-slate-200 p-3">
                        <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-slate-600">Posisi {index + 1}</span>
                            <div className="flex gap-1">
                                <button type="button" className={iconButton} disabled={index === 0} onClick={() => moveLogo(index, -1)} aria-label={`Geser ${name || 'logo baru'} ke kiri`}><ChevronLeft size={16} /></button>
                                <button type="button" className={iconButton} disabled={index === items.length - 1} onClick={() => moveLogo(index, 1)} aria-label={`Geser ${name || 'logo baru'} ke kanan`}><ChevronRight size={16} /></button>
                                <button type="button" className={iconButton} onClick={() => removeLogo(id)} aria-label={`Hapus ${name || 'logo baru'} dari daftar`}><Trash2 size={15} className="text-rose-700" /></button>
                            </div>
                        </div>
                        <label className="block space-y-1 text-xs font-semibold text-slate-700">
                            <span>Nama klien</span>
                            <input className={inputClass} type="text" maxLength={120} required value={name} onChange={event => {
                                const updatedName = event.target.value;
                                onChange({ ...value, items: items.map(item => item.id === id ? { ...item, name: updatedName } : item) });
                            }} />
                        </label>
                        {src && (
                            <button
                                type="button"
                                onClick={() => setScalingId(id)}
                                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-cmp-navy hover:bg-cmp-blue-soft"
                            >
                                <SlidersHorizontal size={13} aria-hidden="true" />
                                <span>Atur Ukuran ({currentScale}%)</span>
                            </button>
                        )}
                        {photoField({ slot: `client_${id}`, original: originalClientLogo(id), label: `Logo ${name || 'klien baru'}` })}
                    </li>
                    );
                })}
            </ol>
            {scalingItem && (
                <ClientLogoScaleModal
                    name={scalingItem.name}
                    src={imageUrl(previewPhotos[`client_${scalingItem.id}`]) || originalClientLogo(scalingItem.id)}
                    initialScale={scalingItem.scale ?? 100}
                    onCancel={() => setScalingId(null)}
                    onSave={nextScale => {
                        onChange({
                            ...value,
                            items: items.map(item => {
                                if (item.id !== scalingItem.id) return item;
                                if (nextScale === 100) {
                                    return { id: item.id, name: item.name };
                                }
                                return { ...item, scale: nextScale };
                            }),
                        });
                        setScalingId(null);
                    }}
                />
            )}
        </section>
    );
}
