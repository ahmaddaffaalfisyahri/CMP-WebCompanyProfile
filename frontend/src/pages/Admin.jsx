import { useState, useEffect, useRef } from 'react';
import {
    Plus, Pencil, Trash2, Image as ImageIcon, Loader2, Bell,
    Settings, Mail, Globe, LogOut, Sliders
} from 'lucide-react';

import cmpLogo from '../assets/CMP_Logo_Transparant.png';
import { API, getAuthHeaders, imageUrl } from '../utils/api';
import useAdminSession from '../hooks/useAdminSession.js';

// Admin Subcomponents
import LoginPortal from '../components/admin/LoginPortal';
import ProjectFormModal from '../components/admin/ProjectFormModal';
import WebsiteSettingsModal from '../components/admin/WebsiteSettingsModal';
import MessagesInboxModal from '../components/admin/MessagesInboxModal';
import ProfileConfigModal from '../components/admin/ProfileConfigModal';
import ConfirmDialog from '../components/admin/ConfirmDialog';
import Toast from '../components/admin/Toast';

function ProjectsTable({ projects, onEdit, onDelete }) {
    return (
        <div className="rounded-lg border border-[#cbdbe8] bg-white">
            <table className="w-full table-fixed text-left text-sm">
                <thead className="border-b border-[#cbdbe8] bg-cmp-blue-soft text-xs font-bold uppercase tracking-wide text-cmp-navy">
                    <tr>
                        <th scope="col" className="rounded-tl-lg px-3 py-3 sm:px-5">Proyek</th>
                        <th scope="col" className="w-20 rounded-tr-lg px-3 py-3 text-right sm:w-40 sm:px-5">Aksi</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-600">
                    {projects.map(project => {
                        const thumbnail = Array.isArray(project.images) ? project.images[0] : null;
                        const category = project.category || project.tag || 'General';
                        return (
                            <tr key={project.id} className="transition hover:bg-[#f0f6fb]">
                                <td className="px-3 py-4 sm:px-5">
                                    <div className="flex items-start gap-3 sm:items-center sm:gap-5">
                                        <div className="flex h-12 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-slate-100 sm:h-20 sm:w-28">
                                            {thumbnail ? <img src={imageUrl(thumbnail, true)} alt="" loading="lazy" className="h-full w-full object-cover" /> : <ImageIcon size={20} className="text-slate-500" aria-hidden="true" />}
                                        </div>
                                        <div className="min-w-0 [overflow-wrap:anywhere]">
                                            <div className="font-bold text-slate-900 sm:text-base">{project.title}</div>
                                            <span className="mt-1 inline-block max-w-full rounded-md bg-cmp-blue-soft px-2 py-0.5 text-xs font-semibold text-cmp-navy">{category}</span>
                                            {project.description && <p className="mt-1.5 line-clamp-2 leading-relaxed text-slate-700">{project.description}</p>}
                                        </div>
                                    </div>
                                </td>
                                <td className="px-3 py-4 align-top sm:px-5 sm:align-middle">
                                    <div className="flex flex-col items-end justify-end gap-1.5 sm:flex-row sm:items-center">
                                        <button
                                            type="button"
                                            onClick={() => onEdit(project)}
                                            className="inline-flex min-h-10 min-w-10 items-center justify-center gap-1.5 rounded-lg border border-[#cbdbe8] bg-cmp-blue-soft px-2.5 text-xs font-semibold text-cmp-navy hover:border-[#8eaac0]"
                                            title="Edit Proyek"
                                            aria-label={`Edit Proyek ${project.title}`}
                                        >
                                            <Pencil size={16} aria-hidden="true" />
                                            <span className="hidden sm:inline">Edit</span>
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => onDelete(project)}
                                            className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-lg text-slate-600 hover:bg-rose-50 hover:text-rose-700"
                                            title="Hapus Proyek"
                                            aria-label={`Hapus Proyek ${project.title}`}
                                        >
                                            <Trash2 size={16} aria-hidden="true" />
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );
}

const navigationAction = 'inline-flex min-h-9 items-center gap-1.5 rounded-md px-2.5 text-sm font-semibold text-white hover:bg-white/12 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white!';

export default function Admin() {
    const { checking, session, notice, start, update, logout } = useAdminSession();

    if (checking) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-slate-50">
                <Loader2 size={36} className="text-cmp-blue animate-spin" />
            </div>
        );
    }

    if (!session) return <LoginPortal onLoginSuccess={start} notice={notice} />;

    return <AdminDashboard currentUser={session.user} onLogout={logout} onProfileUpdated={update} />;
}

function AdminDashboard({ currentUser, onLogout, onProfileUpdated }) {
    const [projects, setProjects]         = useState([]);
    const [fetching, setFetching]         = useState(true);
    const [projectsError, setProjectsError] = useState(false);
    const [formOpen, setFormOpen]         = useState(false);
    const [editing, setEditing]           = useState(null);
    const [saving, setSaving]             = useState(false);
    const [deleteTarget, setDeleteTarget] = useState(null);
    const [profileOpen, setProfileOpen]   = useState(false);
    const [settingsOpen, setSettingsOpen] = useState(false);
    const [inboxOpen, setInboxOpen]       = useState(false);
    const [unreadCount, setUnreadCount]   = useState(0);
    const [toast, setToast]               = useState(null);
    const [arrivalId, setArrivalId]       = useState(null);
    const [dismissedArrival, dismissArrival] = useState(null);
    const latestMessageId = useRef(undefined);
    const showMessageNotice = unreadCount > 0 && Boolean(arrivalId) && dismissedArrival !== arrivalId;

    const notify = (message, type = 'success') => setToast({ message, type });


    // ── Fetch Projects ────────────────────────────────────────────────────────
    const load = () => fetch(`${API}/projects`, { headers: getAuthHeaders() })
        .then(async res => {
            if (!res.ok) throw new Error('Gagal memuat proyek.');
            const data = await res.json();
            if (!Array.isArray(data)) throw new Error('Respons proyek tidak valid.');
            setProjects(data);
            setProjectsError(false);
        })
        .catch(() => setProjectsError(true))
        .finally(() => setFetching(false));

    const reloadProjects = () => {
        setFetching(true);
        setProjectsError(false);
        return load();
    };

    useEffect(() => {
        load();
    }, []);

    useEffect(() => {
        const controller = new AbortController();
        let timer;
        let checking = false;
        async function refreshUnreadCount() {
            if (checking) return;
            checking = true;
            window.clearTimeout(timer);
            try {
                const response = await fetch(`${API}/messages/unread-count`, {
                    headers: getAuthHeaders(), signal: AbortSignal.any([controller.signal, AbortSignal.timeout(8000)]),
                });
                const result = await response.json();
                if (!response.ok || controller.signal.aborted || !result.ok || !Number.isInteger(result.count)) return;

                setUnreadCount(result.count);
                const incomingId = result.latestMessageId;
                if (incomingId === undefined) return;
                if (incomingId && incomingId !== latestMessageId.current && (latestMessageId.current !== undefined || result.count > 0)) {
                    setArrivalId(incomingId);
                }
                latestMessageId.current = incomingId;
            } catch {
                // The next check can recover after a connection failure.
            } finally {
                checking = false;
                if (!controller.signal.aborted) timer = window.setTimeout(refreshUnreadCount, 10_000);
            }
        }
        const refreshOnReturn = () => {
            if (document.visibilityState === 'visible') refreshUnreadCount();
        };
        refreshUnreadCount();
        document.addEventListener('visibilitychange', refreshOnReturn);
        return () => {
            controller.abort();
            window.clearTimeout(timer);
            document.removeEventListener('visibilitychange', refreshOnReturn);
        };
    }, []);

    function openInbox() {
        dismissArrival(arrivalId);
        setInboxOpen(true);
    }

    // ── Save (create / update) ───────────────────────────────────────────────
    const handleSave = async (form) => {
        setSaving(true);
        try {
            const url    = editing ? `${API}/projects/${editing.id}` : `${API}/projects`;
            const method = editing ? 'PUT' : 'POST';
            const res    = await fetch(url, {
                method,
                headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
                body:    JSON.stringify(form),
            });
            if (!res.ok) {
                const data = await res.json().catch(() => null);
                throw new Error(data?.error || 'Gagal menyimpan proyek');
            }
            notify(editing ? 'Proyek berhasil diperbarui!' : 'Proyek berhasil ditambahkan!');
            setFormOpen(false);
            setEditing(null);
            reloadProjects();
        } catch (error) {
            notify(error.message, 'error');
        }
        setSaving(false);
    };

    // ── Delete ───────────────────────────────────────────────────────────────
    const handleDelete = async () => {
        if (!deleteTarget) return;
        try {
            await fetch(`${API}/projects/${deleteTarget.id}`, {
                method: 'DELETE',
                headers: getAuthHeaders()
            });
            notify('Proyek berhasil dihapus');
            setDeleteTarget(null);
            reloadProjects();
        } catch {
            notify('Gagal menghapus proyek', 'error');
        }
    };

    return (
        <div className="cmp-admin min-h-screen bg-[#f1f4fd] font-sans text-slate-800 [--color-cmp-blue-soft:#e9eeff]">
            {/* Top Navigation Bar */}
            <header className="border-b border-cmp-navy bg-linear-to-r from-cmp-navy to-[#223b87] text-white">
                <div className="mx-auto flex min-h-16 max-w-7xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-2.5 sm:px-7 lg:px-12">
                    <div className="flex items-center gap-3">
                        <div className="shrink-0 rounded-md bg-white px-2.5 py-1">
                            <img src={cmpLogo} alt="CMP" className="block h-auto w-[76px] min-[671px]:w-[86px] lg:w-[clamp(108px,7vw,150px)]" />
                        </div>
                        <p className="text-lg font-bold tracking-tight">Panel Admin</p>
                    </div>

                    <nav aria-label="Menu admin" className="flex flex-wrap items-center gap-2">
                        {/* Tombol Kotak Masuk Pesan */}
                        <button
                            onClick={openInbox}
                            className={navigationAction}
                            title="Kotak Masuk Pesan dari Website"
                        >
                            {unreadCount > 0 ? <Bell size={16} aria-hidden="true" /> : <Mail size={16} aria-hidden="true" />}
                            <span>Pesan Masuk</span>
                            {unreadCount > 0 && (
                                <span className="rounded-full bg-cmp-red px-2 py-0.5 text-xs font-bold text-white" aria-label={`${unreadCount} pesan baru`}>
                                    {unreadCount}
                                </span>
                            )}
                        </button>

                        {/* Tombol pengaturan konten dan foto website */}
                        <button
                            onClick={() => setSettingsOpen(true)}
                            className={navigationAction}
                            title="Atur konten, kontak, dan foto website"
                        >
                            <Sliders size={16} aria-hidden="true" />
                            <span>Konten Website</span>
                        </button>

                        {/* Tombol Pengaturan Akun */}
                        <button
                            onClick={() => setProfileOpen(true)}
                            className={navigationAction}
                            title="Konfigurasi Akun & Password"
                        >
                            <Settings size={16} aria-hidden="true" />
                            <span>Akun</span>
                        </button>

                        <a
                            href="/"
                            target="_blank"
                            rel="noreferrer"
                            className={navigationAction}
                        >
                            <Globe size={16} aria-hidden="true" />
                            <span>Lihat Website</span>
                        </a>

                        <button
                            onClick={onLogout}
                            className={navigationAction}
                        >
                            <LogOut size={16} aria-hidden="true" />
                            <span>Keluar</span>
                        </button>
                    </nav>
                </div>
            </header>

            {/* Main Content Area */}
            <main className="mx-auto max-w-7xl px-4 py-7 sm:px-7 sm:py-9 lg:px-12">
                <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <h1 id="database-projects-heading" className="text-2xl font-extrabold tracking-tight text-cmp-navy sm:text-3xl">Portofolio Proyek</h1>
                        {(projects.length > 0 || (!fetching && !projectsError)) && <p className="mt-1 text-sm text-slate-600">{projects.length} proyek tersimpan</p>}
                    </div>

                    <button
                        type="button"
                        onClick={() => { setEditing(null); setFormOpen(true); }}
                        className="flex items-center gap-2 rounded-lg bg-cmp-blue px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-cmp-navy"
                    >
                        <Plus size={18} />
                        <span>Tambah Proyek</span>
                    </button>
                </div>

                <section aria-labelledby="database-projects-heading" className="space-y-3">
                    {projectsError && (
                        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-600">
                            <p role="status">Proyek dari database gagal dimuat.</p>
                            <button type="button" onClick={reloadProjects} className="font-semibold text-cmp-navy underline">Coba lagi</button>
                        </div>
                    )}
                    {projects.length > 0 ? (
                        <ProjectsTable
                            projects={projects}
                            onEdit={project => { setEditing(project); setFormOpen(true); }}
                            onDelete={setDeleteTarget}
                        />
                    ) : fetching ? (
                        <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-600">
                            <Loader2 size={16} className="animate-spin text-cmp-blue" aria-hidden="true" />
                            Memuat proyek dari database…
                        </div>
                    ) : !projectsError && (
                        <p className="rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-600">Belum ada proyek di database.</p>
                    )}
                </section>
            </main>

            {/* Modal Form Add/Edit */}
            {formOpen && (
                <ProjectFormModal
                    initial={editing}
                    projects={projects}
                    onSave={handleSave}
                    onCancel={() => { setFormOpen(false); setEditing(null); }}
                    loading={saving}
                />
            )}

            {/* Confirm Delete Dialog */}
            {deleteTarget && (
                <ConfirmDialog
                    message={`Apakah Anda yakin ingin menghapus proyek "${deleteTarget.title}"?`}
                    onConfirm={handleDelete}
                    onCancel={() => setDeleteTarget(null)}
                />
            )}

            {/* Profile & Password Config Modal */}
            {profileOpen && (
                <ProfileConfigModal
                    currentUser={currentUser}
                    onClose={() => setProfileOpen(false)}
                    onUpdated={(updatedUser, token, msg) => {
                        onProfileUpdated(updatedUser, token);
                        notify(msg || 'Profil berhasil diperbarui!');
                    }}
                />
            )}

            {/* Website Display Settings Modal */}
            {settingsOpen && (
                <WebsiteSettingsModal
                    onClose={() => setSettingsOpen(false)}
                    onSaved={notify}
                />
            )}

            {/* Messages Inbox Modal */}
            {inboxOpen && (
                <MessagesInboxModal
                    onClose={() => setInboxOpen(false)}
                    onUnreadCountChange={setUnreadCount}
                    arrivalId={arrivalId}
                    unreadCount={unreadCount}
                    showMessageNotice={showMessageNotice}
                />
            )}

            <div className="fixed inset-x-4 bottom-4 z-[100] flex flex-col items-end gap-2 pointer-events-none sm:left-auto sm:bottom-6 sm:right-6">
                {showMessageNotice && !inboxOpen && (
                    <Toast
                        key={arrivalId}
                        message={`${unreadCount} pesan baru menunggu tindak lanjut.`}
                        type="info"
                        persistent
                        action={{ label: 'Buka Pesan Masuk', onClick: openInbox }}
                        onClose={() => dismissArrival(arrivalId)}
                    />
                )}
                {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
            </div>
        </div>
    );
}
