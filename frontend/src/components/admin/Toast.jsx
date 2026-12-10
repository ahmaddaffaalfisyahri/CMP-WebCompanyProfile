import { useEffect } from 'react';
import { CheckCircle2, AlertCircle, Mail, X } from 'lucide-react';

export default function Toast({ message, type = 'success', onClose, action, persistent = false }) {
    useEffect(() => {
        if (persistent) return;
        const t = setTimeout(onClose, 3500);
        return () => clearTimeout(t);
    }, [onClose, persistent]);

    const colors = {
        success: 'bg-emerald-500',
        error:   'bg-red-500',
        info:    'bg-cmp-blue',
    };

    return (
        <div className={`cmp-admin-toast pointer-events-auto flex max-w-sm items-start gap-3 rounded-2xl px-4 py-3 text-white shadow-2xl ${colors[type] || colors.info}`}>
            {type === 'success' && <CheckCircle2 size={20} className="shrink-0" aria-hidden="true" />}
            {type === 'error' && <AlertCircle size={20} className="shrink-0" aria-hidden="true" />}
            {type === 'info' && <Mail size={20} className="shrink-0" aria-hidden="true" />}
            <div className="min-w-0 text-sm font-medium">
                <p role="status">{message}</p>
                {action && <button type="button" onClick={action.onClick} className="mt-2 cursor-pointer font-semibold underline underline-offset-4">{action.label}</button>}
            </div>
            <button type="button" aria-label="Tutup notifikasi" onClick={onClose} className="ml-1 shrink-0 cursor-pointer opacity-80 hover:opacity-100">
                <X size={16} />
            </button>
        </div>
    );
}
