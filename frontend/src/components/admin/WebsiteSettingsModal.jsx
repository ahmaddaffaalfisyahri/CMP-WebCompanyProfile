import { useEffect, useRef, useState } from 'react';
import { Crop, ImagePlus, Loader2, RotateCcw, Save, Sliders, X } from 'lucide-react';
import useMotionDismiss from '../../hooks/useMotionDismiss';
import ImageCropModal from './ImageCropModal.jsx';
import ClientLogoSettings from './ClientLogoSettings.jsx';
import { imageUrl } from '../../utils/api.js';
import { defaultWebsiteText, getClientSettings, websiteSections } from '../../utils/websiteContent.js';
import {
    readAppearance,
    readLegacyContact,
    saveAppearance,
    uploadAppearancePhotos,
} from '../../utils/websiteSettings.js';

const fieldClass = 'mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-normal text-slate-900 focus:outline-2 focus:outline-cmp-blue';
const supportedImage = /^image\/(jpeg|png|webp|gif)$/;

function validateField({ name, label, type, min, max, maxLength }, raw) {
    const value = type === 'number' ? Number(raw) : raw;
    if (!raw || raw.length > maxLength ||
        (type === 'number' && (!Number.isInteger(value) || value < min || value > max))) {
        throw new Error(`Periksa isi kolom ${label}.`);
    }
    if (name === 'heroTitle' && (raw.split('\n').length > 3 || raw.split('\n').some(line => !line.trim()))) {
        throw new Error('Judul utama harus berisi 1 sampai 3 baris yang terisi.');
    }
    if (type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(raw)) throw new Error('Periksa format email resmi.');
    if (type === 'tel' && !/\d/.test(raw)) throw new Error('Telepon kantor harus berisi angka.');
    if (type === 'url' && (!raw.startsWith('https://') || !URL.canParse(raw))) {
        throw new Error('Masukkan link Google Maps yang diawali https://.');
    }
    return value;
}

function withoutSlot(values, slot) {
    const remaining = { ...values };
    delete remaining[slot];
    return remaining;
}

function PhotoField({ label, original, saved, pending, onPick, onCrop, onReset, clientLogo = false }) {
    const source = imageUrl(pending?.preview || saved || original, !clientLogo);
    return (
        <div className="min-w-0 overflow-hidden rounded-xl border border-slate-200">
            {source ? <img
                src={source}
                alt={label}
                loading="lazy"
                className={`aspect-video w-full bg-slate-100 ${onCrop ? 'object-cover' : 'object-contain p-3'}`}
                onError={event => {
                    if (original && event.currentTarget.getAttribute('src') !== original) event.currentTarget.src = original;
                }}
            /> : <div className="grid aspect-video place-items-center bg-slate-100 text-slate-500"><ImagePlus size={24} aria-hidden="true" /></div>}
            <div className="space-y-2 p-3">
                <p className="text-sm font-semibold">{label}</p>
                {pending && <p className="truncate text-xs text-slate-600" title={pending.file.name}>{pending.file.name}</p>}
                <div className="flex flex-wrap gap-x-3 gap-y-2 text-xs font-semibold">
                    <label className="inline-flex cursor-pointer items-center gap-1 rounded text-cmp-navy focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-cmp-blue">
                        <ImagePlus size={14} aria-hidden="true" />
                        {clientLogo ? (source ? 'Ganti logo' : 'Pilih logo') : 'Ganti foto'}
                        <input
                            className="sr-only"
                            type="file"
                            aria-label={`Ganti ${label}`}
                            accept="image/jpeg,image/png,image/webp,image/gif"
                            onChange={event => {
                                const file = event.currentTarget.files?.[0];
                                if (file) onPick(file);
                                event.currentTarget.value = '';
                            }}
                        />
                    </label>
                    {onCrop && (
                        <button
                            type="button"
                            onClick={() => onCrop(source)}
                            aria-label={`Crop atau zoom ${label}`}
                            className="inline-flex items-center gap-1 text-cmp-navy hover:underline"
                        >
                            <Crop size={14} aria-hidden="true" /> Crop / Zoom
                        </button>
                    )}
                    {original && (pending || saved) && (
                        <button type="button" onClick={onReset} className="inline-flex items-center gap-1 text-slate-600 hover:text-cmp-navy">
                            <RotateCcw size={13} aria-hidden="true" /> {clientLogo ? 'Logo asli' : 'Foto asli'}
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}

export default function WebsiteSettingsModal({ onClose, onSaved }) {
    const [saving, setSaving] = useState(false);
    const [overlayRef, dismiss] = useMotionDismiss(() => {
        if (!saving) onClose();
    });
    const [tab, setTab] = useState(websiteSections[0].id);
    const [attempt, setAttempt] = useState(0);
    const [baseText, setBaseText] = useState(defaultWebsiteText);
    const [appearance, setAppearance] = useState(null);
    const [text, setText] = useState(defaultWebsiteText);
    const [photos, setPhotos] = useState({});
    const [clients, setClients] = useState(() => getClientSettings({}));
    const [pending, setPending] = useState({});
    const [crop, setCrop] = useState(null);
    const [error, setError] = useState('');
    const previews = useRef(new Map());
    const cropUpload = crop?.temporary ? crop.imageUrl : null;
    const activeSection = websiteSections.find(section => section.id === tab);

    useEffect(() => {
        const controller = new AbortController();
        Promise.all([
            readAppearance(controller.signal),
            readLegacyContact(controller.signal).catch(() => ({})),
        ]).then(([savedAppearance, legacyContact]) => {
            if (controller.signal.aborted) return;
            const base = { ...defaultWebsiteText, ...legacyContact };
            setBaseText(base);
            setText({ ...base, ...savedAppearance.text });
            setPhotos(savedAppearance.photos);
            setClients(getClientSettings(savedAppearance));
            setAppearance(savedAppearance);
        }).catch(failure => {
            if (!controller.signal.aborted) setError(failure.message);
        });
        return () => controller.abort();
    }, [attempt]);

    useEffect(() => {
        const urls = previews.current;
        return () => {
            urls.forEach(url => URL.revokeObjectURL(url));
            urls.clear();
        };
    }, []);

    useEffect(() => {
        if (cropUpload) return () => URL.revokeObjectURL(cropUpload);
    }, [cropUpload]);

    function releasePreview(slot) {
        const url = previews.current.get(slot);
        if (url) URL.revokeObjectURL(url);
        previews.current.delete(slot);
    }

    function openCrop(photo, imageUrl, temporary = false) {
        setCrop({ photo, imageUrl, temporary });
        setError('');
    }

    function choosePhoto(photo, file) {
        if (!supportedImage.test(file.type) || !/\.(jpe?g|png|webp|gif)$/i.test(file.name)) {
            setError('Pilih foto JPG, PNG, WEBP, atau GIF.');
            return;
        }
        if (!file.size || file.size > 10 * 1024 * 1024) {
            setError('Foto harus berisi data dan berukuran maksimal 10 MB.');
            return;
        }
        if (photo.cropFrames) openCrop(photo, URL.createObjectURL(file), true);
        else stagePhoto(photo.slot, file);
    }

    function stagePhoto(slot, file) {
        const preview = URL.createObjectURL(file);
        releasePreview(slot);
        previews.current.set(slot, preview);
        setPending(current => ({ ...current, [slot]: { file, preview } }));
        setError('');
    }

    function resetPhoto(slot) {
        releasePreview(slot);
        setPending(current => withoutSlot(current, slot));
        setPhotos(current => withoutSlot(current, slot));
        setError('');
    }

    function photoField(photo) {
        const { slot, label, original } = photo;
        return <PhotoField
            key={slot}
            label={label}
            original={original}
            saved={photos[slot]}
            pending={pending[slot]}
            clientLogo={slot.startsWith('client_')}
            onPick={file => choosePhoto(photo, file)}
            onCrop={photo.cropFrames ? source => openCrop(photo, source) : undefined}
            onReset={() => resetPhoto(slot)}
        />;
    }

    async function handleSave(event) {
        event.preventDefault();
        if (saving) return;
        const textChanges = {};
        for (const section of websiteSections) {
            try {
                for (const { fields } of section.groups) {
                    for (const field of fields) {
                        const value = validateField(field, String(text[field.name]).trim());
                        if (value !== baseText[field.name]) textChanges[field.name] = value;
                    }
                }
            } catch (failure) {
                setTab(section.id);
                setError(failure.message);
                return;
            }
        }
        for (const { id, name } of clients.items) {
            const slot = `client_${id}`;
            if (!name.trim() || (!pending[slot] && !photos[slot] && id.startsWith('logo-'))) {
                setTab('clients');
                setError('Isi nama dan pilih gambar untuk setiap logo klien.');
                return;
            }
        }

        setSaving(true);
        setError('');
        const nextPhotos = { ...photos };
        try {
            for (const [slot, { file }] of Object.entries(pending)) {
                const [url] = await uploadAppearancePhotos([file]);
                nextPhotos[slot] = url;
                setPhotos(current => ({ ...current, [slot]: url }));
                releasePreview(slot);
                setPending(current => withoutSlot(current, slot));
            }
            await saveAppearance({ text: textChanges, photos: nextPhotos, clients, revision: appearance.revision });
            onSaved('Pengaturan website berhasil diperbarui!');
            onClose();
        } catch (failure) {
            setError(failure.message === 'Failed to fetch' ? 'Gagal menghubungi server.' : failure.message);
        } finally {
            setSaving(false);
        }
    }

    return (
        <>
        {crop && (
            <ImageCropModal
                imageUrl={crop.imageUrl}
                pagePhoto={crop.photo}
                onApply={file => {
                    stagePhoto(crop.photo.slot, file);
                    setCrop(null);
                }}
                onCancel={() => setCrop(null)}
            />
        )}
        <div
            ref={overlayRef}
            className="cmp-admin-overlay fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-2 sm:p-4"
            onClick={saving ? undefined : dismiss}
            inert={Boolean(crop)}
        >
            <div
                className="flex h-[min(46rem,90dvh)] w-full max-w-4xl flex-col overflow-hidden rounded-xl bg-white text-slate-800 shadow-2xl"
                role="dialog"
                aria-modal="true"
                data-busy={saving}
                aria-labelledby="website-settings-title"
                onClick={event => event.stopPropagation()}
            >
                <header className="flex shrink-0 items-start gap-3 border-b border-[#cbdbe8] bg-cmp-blue-soft px-4 py-4 text-cmp-navy sm:px-6">
                    <div className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white text-cmp-navy sm:flex">
                        <Sliders size={20} aria-hidden="true" />
                    </div>
                    <div className="flex-1">
                        <h3 id="website-settings-title" className="text-lg font-bold sm:text-xl">
                            Konten Website
                        </h3>
                        <p className="mt-0.5 text-sm text-slate-600">
                            Pilih bagian yang ingin kamu ubah.
                        </p>
                    </div>
                    <button
                        type="button"
                        disabled={saving}
                        aria-label="Tutup pengaturan"
                        onClick={dismiss}
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md text-slate-600 hover:bg-slate-100"
                    >
                        <X size={16} aria-hidden="true" />
                    </button>
                </header>

                {!appearance ? (
                    <div className="p-8 text-center" aria-live="polite">
                        {error ? <>
                            <p className="text-sm text-cmp-red" role="alert">{error}</p>
                            <button type="button" className="mt-3 text-sm font-bold text-cmp-navy underline" onClick={() => {
                                setError('');
                                setAttempt(value => value + 1);
                            }}>Coba lagi</button>
                        </> : <Loader2 size={28} className="mx-auto animate-spin text-cmp-blue" aria-label="Memuat pengaturan" />}
                    </div>
                ) : (
                    <form onSubmit={handleSave} noValidate className="flex min-h-0 flex-1 flex-col">
                        <div className="flex shrink-0 flex-wrap gap-1 border-b border-slate-200 px-4 py-2 sm:px-6" aria-label="Bagian website" role="group">
                            {websiteSections.map(({ id, label }) => (
                                <button
                                    key={id}
                                    type="button"
                                    aria-pressed={tab === id}
                                    onClick={() => setTab(id)}
                                    className={`min-h-9 rounded-md px-2.5 text-sm font-semibold ${tab === id ? 'bg-cmp-blue-soft text-cmp-navy' : 'text-slate-700 hover:bg-slate-100'}`}
                                >{label}</button>
                            ))}
                        </div>
                        <div key={tab} className="cmp-admin-scroll min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-6">
                            <fieldset disabled={saving} className="cmp-admin-content min-w-0 space-y-5 divide-y divide-slate-200">
                                {tab !== 'clients' && activeSection.groups.map(({ title, fields, photos: groupPhotos }, index) => (
                                    <section key={title ?? activeSection.id} className={index ? 'pt-4' : undefined}>
                                        {title && <h4 className="mb-3 font-bold text-slate-900">{title}</h4>}
                                        <div className={`grid gap-4 ${groupPhotos ? 'md:grid-cols-[minmax(0,1fr)_14rem]' : ''}`}>
                                            <div className="grid content-start gap-3 sm:grid-cols-2">
                                                {fields.map(({ name, label, rows, hint, type, min, max, maxLength }) => {
                                                    const shared = {
                                                        maxLength,
                                                        value: text[name],
                                                        onChange: event => setText(current => ({ ...current, [name]: event.target.value })),
                                                        className: fieldClass,
                                                    };
                                                    return <label key={name} className={`block min-w-0 text-sm font-semibold text-slate-700 ${rows || type === 'url' ? 'sm:col-span-2' : ''}`}>
                                                        {label}
                                                        {rows ? <textarea {...shared} rows={rows} /> : <input {...shared} type={type} min={min} max={max} />}
                                                        {hint && <span className="block text-xs font-normal text-slate-600">{hint}</span>}
                                                    </label>;
                                                })}
                                            </div>
                                            {groupPhotos && <div className="space-y-3">{groupPhotos.map(photoField)}</div>}
                                        </div>
                                    </section>
                                ))}
                                {tab === 'clients' && <ClientLogoSettings
                                    value={clients}
                                    onChange={setClients}
                                    text={text}
                                    onTextChange={(name, value) => setText(current => ({ ...current, [name]: value }))}
                                    onRemove={id => resetPhoto(`client_${id}`)}
                                    photos={photos}
                                    pending={pending}
                                    photoField={photoField}
                                />}
                                {tab === 'portfolio' && <p className="pt-4 text-sm text-slate-600">Edit judul, klien, lingkup pekerjaan, dan foto tiap proyek dari daftar Portofolio Proyek.</p>}
                            </fieldset>
                        </div>
                        <footer className="shrink-0 space-y-3 border-t border-slate-200 px-4 py-3 sm:px-7">
                            {error && <p className="text-sm text-cmp-red" role="alert">{error}</p>}
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <p className="text-xs text-slate-600">{Object.keys(pending).length
                                    ? `${Object.keys(pending).length} foto menunggu diunggah.`
                                    : 'Perubahan diterbitkan saat disimpan.'}</p>
                                <div className="flex gap-2">
                                    <button type="button" disabled={saving} onClick={dismiss} className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">Batal</button>
                                    <button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-xl bg-cmp-blue px-4 py-2 text-sm font-bold text-white hover:bg-cmp-navy disabled:opacity-60">
                                        {saving ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : <Save size={16} aria-hidden="true" />}
                                        {saving ? 'Menyimpan…' : 'Simpan dan Terbitkan'}
                                    </button>
                                </div>
                            </div>
                        </footer>
                    </form>
                )}
            </div>
        </div>
        </>
    );
}
