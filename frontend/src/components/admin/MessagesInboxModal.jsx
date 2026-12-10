import useMotionDismiss from '../../hooks/useMotionDismiss';
import { useState, useEffect } from 'react';
import { Mail, X, Inbox, Archive, Check, RotateCcw, Bell } from 'lucide-react';
import { API, getAuthHeaders } from '../../utils/api';

const deliveryStatus = { pending: 'Email dalam antrean', sent: 'Email diterima server kantor', failed: 'Pengiriman email gagal' };
const replyStatus = { pending: 'Balasan dalam antrean', sent: 'Balasan diterima server email', failed: 'Balasan gagal dikirim' };
const messageStatus = {
    unread: ['Baru', 'bg-amber-100 text-amber-900'],
    contacted: ['Sudah Dihubungi', 'bg-cmp-blue-soft text-cmp-navy'],
    resolved: ['Selesai', 'bg-emerald-100 text-emerald-900'],
    archived: ['Diarsipkan', 'bg-slate-100 text-slate-700'],
};
const secondaryAction = 'inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60';
const mailboxPaths = { inbox: '', history: '/history' };
const mailboxErrors = { inbox: 'Pesan masuk gagal dimuat.', history: 'Riwayat pesan gagal dimuat.' };

export default function MessagesInboxModal({ onClose, onUnreadCountChange, arrivalId, unreadCount, showMessageNotice }) {
    const [overlayRef, dismiss] = useMotionDismiss(onClose);
    const [view, setView] = useState('inbox');
    const [mailboxes, setMailboxes] = useState({});
    const [loadAttempt, setLoadAttempt] = useState(0);
    const [loadErrors, setLoadErrors] = useState({});
    const [actionError, setActionError] = useState('');
    const [actionNotice, setActionNotice] = useState('');
    const [updating, setUpdating] = useState(false);
    const [emailAvailable, setEmailAvailable] = useState(false);
    const [draft, setDraft] = useState(null);
    const isHistory = view === 'history';
    const messages = mailboxes[view];
    const loadError = loadErrors[view];

    useEffect(() => {
        if (updating) return;
        const controller = new AbortController();
        const loadMailbox = async (mailbox, initial) => {
            try {
                const res = await fetch(`${API}/messages${mailboxPaths[mailbox]}`, {
                    headers: getAuthHeaders(),
                    signal: controller.signal,
                });
                const result = await res.json();
                if (!res.ok || !result.ok || !Array.isArray(result.data)) throw new Error('Respons pesan tidak valid');
                if (controller.signal.aborted) return;
                setMailboxes(current => ({ ...current, [mailbox]: result.data }));
                setEmailAvailable(result.emailAvailable === true);
                setLoadErrors(current => current[mailbox] ? { ...current, [mailbox]: '' } : current);
                if (mailbox === 'inbox') onUnreadCountChange(result.data.filter(message => message.status === 'unread').length);
            } catch {
                if (initial && !controller.signal.aborted) {
                    setLoadErrors(current => ({ ...current, [mailbox]: mailboxErrors[mailbox] }));
                }
            }
        };
        const refreshMessages = (initial = false) => {
            loadMailbox('inbox', initial);
            loadMailbox('history', initial);
        };
        refreshMessages(true);
        const refresh = window.setInterval(refreshMessages, 20_000);
        return () => { controller.abort(); window.clearInterval(refresh); };
    }, [arrivalId, loadAttempt, onUnreadCountChange, updating]);

    function updateCachedMessage(message) {
        const destination = message.archived_at ? 'history' : 'inbox';
        setMailboxes(current => {
            const next = { ...current };
            for (const mailbox of Object.keys(current)) {
                const remaining = current[mailbox].filter(item => item.id !== message.id);
                const date = mailbox === 'history' ? 'archived_at' : 'created_at';
                next[mailbox] = mailbox === destination
                    ? [...remaining, message].sort((a, b) => new Date(b[date]) - new Date(a[date]))
                    : remaining;
            }
            return next;
        });
    }

    function changeView(nextView) {
        if (nextView === view) return;
        setActionError('');
        setActionNotice('');
        setDraft(null);
        setView(nextView);
    }

    async function updateMessage(message, status, confirmedEmailSent = false) {
        const archive = status === 'archived';
        if (archive && !confirm('Pindahkan pesan ini ke Riwayat?')) return;
        setUpdating(true);
        setActionError('');
        setActionNotice('');
        try {
            const response = await fetch(`${API}/messages/${encodeURIComponent(message.id)}/${archive ? 'archive' : 'status'}`, {
                method: 'PUT',
                headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
                body: archive ? undefined : JSON.stringify({ status, confirmedEmailSent }),
            });
            const result = await response.json();
            if (!response.ok || !result.ok || result.data?.id !== message.id ||
                (!archive && result.data.status !== status) || Boolean(result.data.archived_at) !== (status !== 'unread')) {
                throw new Error('Perubahan pesan tidak dikonfirmasi');
            }
            updateCachedMessage(result.data);
            if (status === 'resolved') setDraft(current => current?.id === message.id ? null : current);
            if (Number.isInteger(result.unreadCount)) onUnreadCountChange(result.unreadCount);
            else if (!isHistory) onUnreadCountChange(messages.filter(item => item.id !== message.id && item.status === 'unread').length);
            setActionNotice(status === 'resolved' ? 'Pesan ditandai selesai.' : status === 'unread'
                ? 'Pesan dikembalikan ke Kotak Masuk.' : 'Pesan dipindahkan ke Riwayat.');
        } catch {
            setActionError(archive ? 'Pesan gagal dipindahkan ke riwayat.' : 'Status pesan gagal diubah.');
        } finally {
            setUpdating(false);
        }
    }

    function openReply(message) {
        setActionError('');
        setActionNotice('');
        const name = message.name?.replace(/\s+/g, ' ').trim();
        const topic = message.subject?.replace(/\s+/g, ' ').trim();
        const subject = topic && topic !== 'Pertanyaan Umum'
            ? `PT Cipta Maju Persada | Tanggapan atas ${topic}`.slice(0, 160)
            : 'PT Cipta Maju Persada | Tanggapan atas Pesan Anda';
        const text = [
            `Yth. Bapak/Ibu${name ? ` ${name}` : ''},`,
            '',
            'Terima kasih telah menghubungi PT Cipta Maju Persada. Kami telah menerima pesan yang Bapak/Ibu sampaikan melalui website kami.',
            '',
            'Jika ada informasi tambahan yang ingin disampaikan, Bapak/Ibu dapat membalas email ini.',
            '',
            'Hormat kami,',
            'Tim PT Cipta Maju Persada',
        ].join('\n');
        setDraft({ id: message.id, requestId: crypto.randomUUID(), subject, text, emailAppOpened: false });
    }

    async function sendReply(event) {
        event.preventDefault();
        if (!emailAvailable || !draft?.subject.trim() || !draft.text.trim() || updating) return;
        setUpdating(true);
        setActionError('');
        try {
            const { id, requestId, subject, text } = draft;
            const response = await fetch(`${API}/messages/${encodeURIComponent(id)}/reply`, {
                method: 'POST',
                headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
                body: JSON.stringify({ requestId, subject, text }),
            });
            const result = await response.json();
            if (!response.ok || !result.ok || result.data?.id !== id) throw new Error(result.error || 'Balasan gagal masuk antrean.');
            updateCachedMessage(result.data);
            setDraft(null);
            setActionNotice('Balasan masuk antrean. Status pesan berubah saat email diterima server tujuan.');
        } catch (error) {
            setActionError(error.message);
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
                className="relative flex h-[min(44rem,calc(100dvh-2rem))] w-full max-w-5xl flex-col overflow-hidden rounded-3xl bg-white p-4 text-slate-800 shadow-2xl sm:p-8"
                role="dialog"
                aria-modal="true"
                aria-labelledby="messages-title"
                onClick={e => e.stopPropagation()}
            >
                <div className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-100 pb-4">
                    <div className="flex items-center gap-3">
                        <div className="h-10 w-10 shrink-0 rounded-2xl bg-cmp-blue-soft flex items-center justify-center text-cmp-blue">
                            <Mail size={20} />
                        </div>
                        <div>
                            <h3 id="messages-title" className="text-lg font-bold text-slate-900">Pesan Website</h3>
                            <p className="text-xs text-slate-500">Pesan dan pertanyaan dari calon klien melalui website</p>
                        </div>
                    </div>
                    <button
                        type="button"
                        aria-label="Tutup pesan"
                        onClick={dismiss}
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-500 transition cursor-pointer"
                    >
                        <X size={16} />
                    </button>
                </div>
                <div className="mt-4 flex shrink-0 flex-wrap items-center justify-between gap-2">
                    <div role="group" aria-label="Tampilan pesan" className="flex flex-wrap gap-2">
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
                    <div role="status" aria-atomic="true">
                        {unreadCount > 0 && (
                            <p className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold ${showMessageNotice ? 'cmp-admin-content bg-cmp-red text-white' : 'bg-rose-50 text-rose-800'}`} key={arrivalId}>
                                <Bell size={14} aria-hidden="true" /> {unreadCount} pesan baru
                            </p>
                        )}
                    </div>
                </div>
                <div key={view} className="cmp-admin-scroll mt-4 min-h-0 flex-1 overflow-y-auto p-1" role="region" aria-label={isHistory ? 'Riwayat pesan' : 'Daftar pesan masuk'} tabIndex={0}>
                {actionError && <p role="alert" className="mb-3 text-sm text-rose-700">{actionError}</p>}
                {actionNotice && <p role="status" className="mb-3 text-sm text-cmp-navy">{actionNotice}</p>}
                {loadError && !messages && (
                    <div className="py-16 text-center">
                        <p role="alert" className="text-sm text-rose-700">{loadError}</p>
                        <button type="button" className="mt-3 text-sm font-semibold text-cmp-navy underline cursor-pointer" onClick={() => {
                            setLoadErrors(current => ({ ...current, [view]: '' }));
                            setLoadAttempt(attempt => attempt + 1);
                        }}>
                            Coba lagi
                        </button>
                    </div>
                )}
                {!messages && !loadError && <p role="status" className="py-16 text-center text-sm text-slate-600">Memuat pesan…</p>}
                {messages?.length === 0 && (
                    <div className="cmp-admin-content py-16 text-center">
                        <Inbox size={40} className="mx-auto text-slate-300 mb-2" />
                        <p className="text-sm font-semibold text-slate-600">{isHistory ? 'Belum ada pesan di riwayat' : 'Belum ada pesan masuk'}</p>
                        <p className="text-xs text-slate-400 mt-0.5">{isHistory ? 'Pesan yang sudah dihubungi, selesai, atau diarsipkan akan tampil di sini' : 'Pesan dari formulir kontak website akan tampil di sini'}</p>
                    </div>
                )}
                {messages?.length > 0 && (
                    <div className="cmp-admin-content space-y-3">
                        {messages.map(msg => {
                            const status = msg.archived_at && msg.status === 'unread' ? 'archived' : msg.status;
                            const [label, badgeClass] = messageStatus[status] || messageStatus.unread;
                            const pendingReply = msg.replies?.some(reply => reply.status === 'pending');
                            const editingReply = draft?.id === msg.id;
                            return (
                                <div
                                    key={msg.id}
                                    className={`p-4 rounded-2xl border transition ${
                                        !isHistory && msg.status === 'unread'
                                            ? 'bg-cmp-blue-soft/50 border-cmp-blue/30'
                                            : 'bg-white border-slate-200'
                                    }`}
                                >
                                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
                                        <div className="flex min-w-0 flex-wrap items-center gap-2">
                                            <h4 className="font-bold text-sm text-cmp-navy [overflow-wrap:anywhere]">{msg.name}</h4>
                                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${badgeClass}`}>
                                                {label}
                                            </span>
                                        </div>
                                        <div className="text-[11px] text-slate-500">
                                            {isHistory && <>Diterima </>}
                                            <time dateTime={msg.created_at}>{new Date(msg.created_at).toLocaleString('id-ID')}</time>
                                            {isHistory && <div>Masuk Riwayat <time dateTime={msg.archived_at}>{new Date(msg.archived_at).toLocaleString('id-ID')}</time></div>}
                                        </div>
                                    </div>

                                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500 mb-2 font-medium [overflow-wrap:anywhere]">
                                        <span>✉️ {msg.email}</span>
                                        {msg.phone && msg.phone !== '-' && <span>📞 {msg.phone}</span>}
                                        {deliveryStatus[msg.email_delivery?.status] && <span>{deliveryStatus[msg.email_delivery.status]}</span>}
                                    </div>

                                    <p className="text-xs sm:text-sm text-slate-700 bg-white/70 p-3 rounded-xl border border-slate-100 leading-relaxed whitespace-pre-wrap [overflow-wrap:anywhere]">
                                        {msg.message}
                                    </p>

                                    {msg.replies?.length > 0 && <details className="mt-3 text-xs text-slate-600">
                                        <summary className="cursor-pointer font-semibold">Balasan ({msg.replies.length}) · {replyStatus[msg.replies.at(-1).status]}</summary>
                                        {msg.replies.map(reply => <div key={reply.id} className="mt-2 rounded-lg border border-slate-200 bg-white p-3">
                                            <div className="font-semibold text-slate-800">{reply.subject}</div>
                                            <p className="mt-1 whitespace-pre-wrap [overflow-wrap:anywhere]">{reply.text}</p>
                                            <p className="mt-1">{replyStatus[reply.status]}</p>
                                        </div>)}
                                    </details>}

                                    {editingReply && <form onSubmit={sendReply} className="cmp-admin-content mt-3 space-y-3 rounded-lg border border-slate-200 bg-white p-3">
                                        <p className="text-xs text-slate-600">Kepada <strong>{msg.email}</strong></p>
                                        <label className="block text-xs font-semibold">Subjek
                                            <input value={draft.subject} maxLength={160} required disabled={updating} onChange={event => setDraft({ ...draft, subject: event.target.value })} className="mt-1 w-full rounded-md border border-slate-300 p-2 text-sm font-normal" />
                                        </label>
                                        <label className="block text-xs font-semibold">Isi balasan
                                                <textarea value={draft.text} maxLength={5000} required disabled={updating} onChange={event => setDraft({ ...draft, text: event.target.value })} rows={8} className="mt-1 w-full rounded-md border border-slate-300 p-2 text-sm font-normal" />
                                        </label>
                                            {!emailAvailable && <p className="text-xs text-slate-600">{draft.emailAppOpened
                                                ? 'Setelah email dikirim dari aplikasi email, kembali ke sini dan klik Tandai Selesai.'
                                                : 'Periksa draf ini, lalu buka aplikasi email untuk mengirimnya.'}</p>}
                                        <div className="flex flex-wrap justify-end gap-2">
                                            <button type="button" disabled={updating} onClick={() => setDraft(null)} className={secondaryAction}>Batal</button>
                                                {emailAvailable ? <button type="submit" disabled={updating} className="rounded-lg bg-cmp-navy px-3 py-2 text-xs font-semibold text-white disabled:opacity-60">Kirim Balasan</button> : <>
                                                    <a
                                                        href={`mailto:${encodeURIComponent(msg.email).replace('%40', '@')}?subject=${encodeURIComponent(draft.subject)}&body=${encodeURIComponent(draft.text)}`}
                                                        onClick={() => setDraft(current => ({ ...current, emailAppOpened: true }))}
                                                        className={draft.emailAppOpened ? secondaryAction : 'rounded-lg bg-cmp-navy px-3 py-2 text-xs font-semibold text-white'}
                                                    >Buka Aplikasi Email</a>
                                                    {draft.emailAppOpened && <button type="button" disabled={updating} onClick={() => updateMessage(msg, 'resolved', true)} className="inline-flex items-center gap-1.5 rounded-lg bg-cmp-navy px-3 py-2 text-xs font-semibold text-white disabled:opacity-60"><Check size={14} aria-hidden="true" /> Tandai Selesai</button>}
                                                </>}
                                        </div>
                                    </form>}

                                    {!editingReply && <div className="mt-3 flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-2">
                                        {(!isHistory || status === 'contacted') && <button type="button" disabled={updating || pendingReply} onClick={() => openReply(msg)} className="inline-flex items-center gap-1.5 rounded-lg bg-cmp-navy px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-60">
                                            <Mail size={14} aria-hidden="true" /> {pendingReply ? 'Balasan dalam antrean' : 'Balas Email'}
                                        </button>}
                                        {!isHistory && <>
                                            <button type="button" disabled={updating} onClick={() => updateMessage(msg, 'contacted')} className={secondaryAction}><Check size={14} aria-hidden="true" /> Tandai Sudah Dihubungi</button>
                                            <button type="button" disabled={updating} onClick={() => updateMessage(msg, 'archived')} className={secondaryAction}><Archive size={14} aria-hidden="true" /> Arsipkan</button>
                                        </>}
                                        {isHistory && status === 'contacted' && <button type="button" disabled={updating} onClick={() => updateMessage(msg, 'resolved')} className={secondaryAction}><Check size={14} aria-hidden="true" /> Tandai Selesai</button>}
                                        {isHistory && <button type="button" disabled={updating} onClick={() => updateMessage(msg, 'unread')} className={secondaryAction}><RotateCcw size={14} aria-hidden="true" /> Buka Kembali</button>}
                                    </div>}
                                </div>
                            );
                        })}
                    </div>
                )}
                </div>
            </div>
        </div>
    );
}
