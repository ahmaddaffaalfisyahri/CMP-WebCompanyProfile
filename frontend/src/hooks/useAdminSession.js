import { useEffect, useState } from 'react';
import { API } from '../utils/api.js';

const tokenKey = 'cmp_admin_token';
const userKey = 'cmp_admin_user';
const activityKey = 'cmp_admin_last_activity';
const presenceKey = 'cmp_admin_last_seen';
const idleLimit = 60 * 60 * 1000;
const reopenLimit = 20 * 60 * 1000;
const pingInterval = 30_000;
const pingTimeout = 8_000;
const activityEvents = ['pointerdown', 'keydown', 'touchstart', 'wheel', 'input'];

const messages = {
    offline: 'Koneksi ke server terputus. Silakan masuk kembali setelah koneksi pulih.',
    idle: 'Anda keluar otomatis setelah 1 jam tidak aktif. Silakan masuk kembali.',
    reopened: 'Sesi berakhir karena Admin Panel ditinggalkan selama 20 menit atau lebih. Silakan masuk kembali.',
    expired: 'Sesi admin telah berakhir. Silakan masuk kembali.',
    manual: 'Anda telah berhasil keluar.',
};

function elapsedSince(key) {
    const timestamp = Number(localStorage.getItem(key));
    return timestamp > 0 ? Math.max(0, Date.now() - timestamp) : Infinity;
}

function remember(key) {
    localStorage.setItem(key, String(Date.now()));
}

function clearSession(token) {
    if (localStorage.getItem(tokenKey) !== token) return;

    localStorage.removeItem(tokenKey);
    localStorage.removeItem(userKey);
    localStorage.removeItem(activityKey);
    localStorage.removeItem(presenceKey);
}

function getSessionProblem(reopening = false) {
    if (!navigator.onLine) return 'offline';
    if (reopening && elapsedSince(presenceKey) >= reopenLimit) return 'reopened';
    if (elapsedSince(activityKey) >= idleLimit) return 'idle';
    return null;
}

async function verifySession(token, controller) {
    const timeout = window.setTimeout(() => controller.abort(), pingTimeout);
    try {
        const response = await fetch(`${API}/auth/verify`, {
            headers: { Authorization: `Bearer ${token}` },
            cache: 'no-store',
            signal: controller.signal,
        });
        if (response.status === 401 || response.status === 403) return { reason: 'expired' };
        if (!response.ok) return { reason: 'offline' };

        const result = await response.json();
        if (!result.ok || !result.user) return { reason: 'expired' };
        return { user: result.user };
    } catch {
        return { reason: 'offline' };
    } finally {
        window.clearTimeout(timeout);
    }
}

export default function useAdminSession() {
    const [checking, setChecking] = useState(true);
    const [session, setSession] = useState(null);
    const [notice, setNotice] = useState('');
    const token = session?.token;

    useEffect(() => {
        const savedToken = localStorage.getItem(tokenKey);
        if (!savedToken) {
            setChecking(false);
            return;
        }

        const reason = getSessionProblem(true);
        if (reason) {
            clearSession(savedToken);
            setNotice(messages[reason]);
            setChecking(false);
            return;
        }

        const controller = new AbortController();
        let disposed = false;
        verifySession(savedToken, controller).then(result => {
            if (disposed) return;
            if (localStorage.getItem(tokenKey) === savedToken) {
                const problem = result.reason || getSessionProblem();
                if (problem) {
                    clearSession(savedToken);
                    setNotice(messages[problem]);
                } else {
                    remember(presenceKey);
                    setSession({ token: savedToken, user: result.user });
                }
            }
            setChecking(false);
        });
        return () => {
            disposed = true;
            controller.abort();
        };
    }, []);

    useEffect(() => {
        if (!token) return;

        let active = true;
        let suspended = false;
        let verification;
        let idleTimer;

        function end(reason) {
            if (!active) return;
            active = false;
            verification?.abort();
            clearSession(token);
            setSession(current => current?.token === token ? null : current);
            setNotice(messages[reason]);
        }

        function check(reopening = false) {
            if (!active || suspended) return false;
            const reason = localStorage.getItem(tokenKey) !== token ? 'expired' : getSessionProblem(reopening);
            if (reason) end(reason);
            return !reason;
        }

        function scheduleIdleCheck() {
            window.clearTimeout(idleTimer);
            if (!check()) return;
            idleTimer = window.setTimeout(scheduleIdleCheck, idleLimit - elapsedSince(activityKey));
        }

        async function heartbeat() {
            if (!check() || verification) return;

            const controller = new AbortController();
            verification = controller;
            const result = await verifySession(token, controller);
            if (verification !== controller) return;
            verification = undefined;
            if (!check()) return;
            if (result.reason) end(result.reason);
            else remember(presenceKey);
        }

        function onActivity() {
            if (!check() || elapsedSince(activityKey) < 1000) return;
            remember(activityKey);
            remember(presenceKey);
        }

        function onHide() {
            if (check()) remember(presenceKey);
            suspended = true;
            verification?.abort();
            verification = undefined;
        }

        function onShow() {
            if (!suspended) return;
            suspended = false;
            if (!check(true)) return;
            scheduleIdleCheck();
            void heartbeat();
        }

        function onVisible() {
            if (document.visibilityState === 'visible') void heartbeat();
        }

        function onStorage(event) {
            if (!event.key || event.key === tokenKey) check();
        }

        const onOffline = () => end('offline');
        scheduleIdleCheck();
        const interval = window.setInterval(heartbeat, pingInterval);
        activityEvents.forEach(event => window.addEventListener(event, onActivity, { passive: true }));
        window.addEventListener('offline', onOffline);
        window.addEventListener('pagehide', onHide);
        window.addEventListener('pageshow', onShow);
        window.addEventListener('storage', onStorage);
        document.addEventListener('visibilitychange', onVisible);

        return () => {
            active = false;
            verification?.abort();
            window.clearInterval(interval);
            window.clearTimeout(idleTimer);
            activityEvents.forEach(event => window.removeEventListener(event, onActivity));
            window.removeEventListener('offline', onOffline);
            window.removeEventListener('pagehide', onHide);
            window.removeEventListener('pageshow', onShow);
            window.removeEventListener('storage', onStorage);
            document.removeEventListener('visibilitychange', onVisible);
        };
    }, [token]);

    function start(tokenValue, user) {
        localStorage.setItem(userKey, JSON.stringify(user));
        remember(activityKey);
        remember(presenceKey);
        localStorage.setItem(tokenKey, tokenValue);
        setNotice('');
        setSession({ token: tokenValue, user });
    }

    function update(user, nextToken) {
        if (!token || localStorage.getItem(tokenKey) !== token) return;
        start(nextToken || token, user);
    }

    function logout() {
        if (!token) return;
        clearSession(token);
        setSession(null);
        setNotice(messages.manual);
        void fetch(`${API}/auth/logout`, {
            method: 'POST',
            headers: { Authorization: `Bearer ${token}` },
        }).catch(() => {});
    }

    return { checking, session, notice, start, update, logout };
}
