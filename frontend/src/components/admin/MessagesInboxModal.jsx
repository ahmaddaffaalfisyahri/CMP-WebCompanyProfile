import useMotionDismiss from '../../hooks/useMotionDismiss';
import { useState, useEffect } from 'react';
import { Mail, X, Loader2, Inbox, Trash2, CheckSquare, Square } from 'lucide-react';
import { API, getAuthHeaders } from '../../utils/api';

const deliveryStatus = { pending: 'Email dalam antrean', sent: 'Email diterima server kantor', failed: 'Pengiriman email gagal' };

export default function MessagesInboxModal({ onClose, onUnreadCountChange }) {
    const [overlayRef, dismiss] = useMotionDismiss(onClose);
    const [view, setView] = useState('inbox');
    const [messages, setMessages] = useState([]);
    const [loading, setLoading] = useState(true);
    const [loadAttempt, setLoadAttempt] = useState(0);
    const [loadError, setLoadError] = useState('');
    const [actionError, setActionError] = useState('');
    const [actionNotice, setActionNotice] = useState('');
    const [updating, setUpdating] = useState(false);
    const isHistory = view === 'history';

    useEffect(() => {
        if (updating) return;
        const controller = new AbortController();
        const refreshMessages = (initial = false) => fetch(`${API}/messages${isHistory ? '/history' : ''}`, {
            headers: getAuthHeaders(),
            signal: controller.signal,
        })
            .then(async res => {
                const result = await res.json();
                if (!res.ok || !result.ok || !Array.isArray(result.data)) throw new Error('Respons pesan tidak valid');
                if (controller.signal.aborted) return;
                setMessages(result.data);
                setLoadError('');
                if (!isHistory) onUnreadCountChange(result.data.filter(message => message.status === 'unread').length);
            })
            .catch(() => {
                if (initial && !controller.signal.aborted) setLoadError(isHistory ? 'Riwayat pesan gagal dimuat.' : 'Pesan masuk gagal dimuat.');
            })
            .finally(() => {
                if (!controller.signal.aborted) setLoading(false);
            });
        refreshMessages(true);
        const refresh = window.setInterval(refreshMessages, 20_000);
        return () => { controller.abort(); window.clearInterval(refresh); };
    }, [isHistory, loadAttempt, onUnreadCountChange, updating]);

    function changeView(nextView) {
        if (nextView === view) return;
        setLoadError('');
        setActionError('');
        setActionNotice('');
        setLoading(true);
        setView(nextView);
    }

    async function updateMessage(message, action) {
        const archive = action === 'archive';
        const status = message.status === 'unread' ? 'contacted' : 'unread';
        const movesToHistory = archive || status === 'contacted';
        if (archive && !confirm('Hapus pesan ini dari kotak masuk? Pesan tetap tersimpan di Riwayat.')) return;
        setUpdating(true);
        setActionError('');
        setActionNotice('');
        try {
            const response = await fetch(`${API}/messages/${encodeURIComponent(message.id)}/${action}`, {
                method: 'PUT',
                headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
                body: archive ? undefined : JSON.stringify({ status }),
            });
            const result = await response.json();
            if (!response.ok || !result.ok || result.data?.id !== message.id ||
                (!archive && result.data.status !== status) || (movesToHistory && !result.data.archived_at)) {
                throw new Error('Perubahan pesan tidak dikonfirmasi');
            }
            const nextMessages = movesToHistory
                ? messages.filter(item => item.id !== message.id)
                : messages.map(item => item.id === message.id ? result.data : item);
            setMessages(nextMessages);
            onUnreadCountChange(nextMessages.filter(item => item.status === 'unread').length);
            if (movesToHistory) setActionNotice('Pesan dipindahkan ke Riwayat.');
        } catch {
            setActionError(archive ? 'Pesan gagal dipindahkan ke riwayat.' : 'Status pesan gagal diubah.');
        } finally {
            setUpdating(false);
        }
    }

    return (
        <div
            ref={overlayRef}
            className="cmp-admin-overlay fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
            onClick={dismiss}
        >
            <div
                className="relative w-full max-w-4xl max-h-[92vh] overflow-y-auto rounded-3xl bg-white shadow-2xl p-6 sm:p-8 text-slate-800"
                onClick={e => e.stopPropagation()}
            >
                <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                    <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-2xl bg-cmp-blue-soft flex items-center justify-center text-cmp-blue">
                            <Mail size={20} />
                        </div>
                        <div>
                            <h3 className="text-lg font-bold text-slate-900">Kotak Masuk Pesan (Inbox Leads)</h3>
                            <p className="text-xs text-slate-500">Pesan dan pertanyaan dari calon klien melalui website</p>
                        </div>
                    </div>
                    <button
                        type="button"
                        aria-label="Tutup pesan"
                        onClick={dismiss}
                        className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-500 transition cursor-pointer"
                    >
                        <X size={16} />
                    </button>
                </div>

                <div role="group" aria-label="Tampilan pesan" className="mt-4 flex flex-wrap gap-2">
                    {[['inbox', 'Kotak Masuk'], ['history', 'Riwayat']].map(([key, label]) => (
                        <button
                            key={key}
                            type="button"
                            aria-pressed={view === key}
                            disabled={updating}
                            onClick={() => changeView(key)}
                            className={`rounded-lg px-4 py-2 text-sm font-semibold transition cursor-pointer disabled:opacity-60 ${view === key ? 'bg-cmp-navy text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
                        >
                            {label}
                        </button>
                    ))}
                </div>
                {actionError && <p role="alert" className="mt-4 text-sm text-rose-700">{actionError}</p>}
                {actionNotice && <p role="status" className="mt-4 text-sm text-cmp-navy">{actionNotice}</p>}

                {loading ? (
                    <div role="status" className="py-16 flex justify-center">
                        <Loader2 size={32} className="text-cmp-blue animate-spin" aria-hidden="true" />
                        <span className="sr-only">Memuat pesan</span>
                    </div>
                ) : loadError ? (
                    <div className="py-16 text-center">
                        <p role="alert" className="text-sm text-rose-700">{loadError}</p>
                        <button type="button" className="mt-3 text-sm font-semibold text-cmp-navy underline cursor-pointer" onClick={() => {
                            setLoading(true);
                            setLoadError('');
                            setLoadAttempt(attempt => attempt + 1);
                        }}>
                            Coba lagi
                        </button>
                    </div>
                ) : messages.length === 0 ? (
                    <div className="py-16 text-center">
                        <Inbox size={40} className="mx-auto text-slate-300 mb-2" />
                        <p className="text-sm font-semibold text-slate-600">{isHistory ? 'Belum ada pesan di riwayat' : 'Belum ada pesan masuk'}</p>
                        <p className="text-xs text-slate-400 mt-0.5">{isHistory ? 'Pesan yang dihapus dari kotak masuk akan tampil di sini' : 'Pesan dari formulir kontak website akan tampil di sini'}</p>
                    </div>
                ) : (
                    <div className="mt-5 space-y-3">
                        {messages.map((msg) => (
                            <div
                                key={msg.id}
                                className={`p-4 rounded-2xl border transition ${
                                    !isHistory && msg.status === 'unread'
                                        ? 'bg-cmp-blue-soft/50 border-cmp-blue/30'
                                        : 'bg-white border-slate-200'
                                }`}
                            >
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
                                    <div className="flex items-center gap-2">
                                        <h4 className="font-bold text-sm text-cmp-navy">{msg.name}</h4>
                                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                            msg.status === 'unread'
                                                ? 'bg-amber-100 text-amber-800'
                                                : 'bg-emerald-100 text-emerald-800'
                                        }`}>
                                            {msg.status === 'unread' ? 'Baru' : 'Sudah Dihubungi'}
                                        </span>
                                    </div>
                                    <div className="text-[11px] text-slate-500">
                                        {isHistory && <>Diterima </>}
                                        <time dateTime={msg.created_at}>{new Date(msg.created_at).toLocaleString('id-ID')}</time>
                                        {isHistory && <div>Diarsipkan <time dateTime={msg.archived_at}>{new Date(msg.archived_at).toLocaleString('id-ID')}</time></div>}
                                    </div>
                                </div>

                                <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500 mb-2 font-medium">
                                    <span>✉️ {msg.email}</span>
                                    {msg.phone && msg.phone !== '-' && <span>📞 {msg.phone}</span>}
                                    {deliveryStatus[msg.email_delivery?.status] && <span>{deliveryStatus[msg.email_delivery.status]}</span>}
                                </div>

                                <p className="text-xs sm:text-sm text-slate-700 bg-white/70 p-3 rounded-xl border border-slate-100 leading-relaxed whitespace-pre-wrap">
                                    {msg.message}
                                </p>

                                {!isHistory && <div className="mt-3 flex items-center justify-end gap-2 pt-2 border-t border-slate-100/60">
                                    <button
                                        type="button"
                                        disabled={updating}
                                        onClick={() => updateMessage(msg, 'status')}
                                        className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 font-medium transition cursor-pointer disabled:opacity-60"
                                    >
                                        {msg.status === 'unread' ? <CheckSquare size={14} className="text-emerald-500" /> : <Square size={14} />}
                                        <span>{msg.status === 'unread' ? 'Tandai Sudah Dihubungi' : 'Tandai Belum'}</span>
                                    </button>
                                    <button
                                        type="button"
                                        disabled={updating}
                                        onClick={() => updateMessage(msg, 'archive')}
                                        className="inline-flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-lg text-rose-600 hover:bg-rose-50 transition cursor-pointer disabled:opacity-60"
                                        title="Hapus dari kotak masuk"
                                    >
                                        <Trash2 size={14} />
                                        <span>Hapus</span>
                                    </button>
                                </div>}
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
