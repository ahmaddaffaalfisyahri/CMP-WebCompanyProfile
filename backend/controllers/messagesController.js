const fs = require('fs');
const path = require('path');
const { randomUUID } = require('node:crypto');
const { emailConfigured, isEmailAddress, sendContactEmail } = require('../contactEmail');

const MESSAGES_FILE = path.join(__dirname, '..', 'data', 'messages.json');
const emailRetryDelays = [60_000, 300_000, 1_800_000];
let deliveringEmail = false;

function getMessages() {
    try {
        const raw = fs.readFileSync(MESSAGES_FILE, 'utf-8');
        return JSON.parse(raw);
    } catch (error) {
        if (error.code === 'ENOENT') return [];
        throw error;
    }
}

function saveMessages(data) {
    const temporaryFile = `${MESSAGES_FILE}.${randomUUID()}.tmp`;
    try {
        fs.writeFileSync(temporaryFile, JSON.stringify(data, null, 2), { encoding: 'utf-8', mode: 0o600 });
        fs.renameSync(temporaryFile, MESSAGES_FILE);
    } finally {
        fs.rmSync(temporaryFile, { force: true });
    }
}

async function deliverPendingEmails() {
    if (!emailConfigured || deliveringEmail) return;
    deliveringEmail = true;
    try {
        const pending = getMessages().filter(item => item.email_delivery?.status === 'pending' &&
            item.email_delivery.nextAttemptAt <= Date.now());
        for (const item of pending) {
            let delivery;
            try {
                await sendContactEmail(item);
                delivery = { status: 'sent' };
            } catch (error) {
                const attempts = item.email_delivery.attempts + 1;
                const retryDelay = emailRetryDelays[attempts - 1];
                delivery = retryDelay ? { status: 'pending', attempts, nextAttemptAt: Date.now() + retryDelay } : { status: 'failed' };
                console.warn('Pengiriman email kontak CMP gagal:', error.code || error.name);
            }
            const messages = getMessages();
            const current = messages.find(message => message.id === item.id);
            if (current) {
                current.email_delivery = delivery;
                saveMessages(messages);
            }
        }
    } catch (error) {
        console.error('Antrean email kontak CMP gagal diproses:', error.code || error.name);
    } finally {
        deliveringEmail = false;
    }
}

function startEmailDelivery() {
    if (!emailConfigured) return;
    void deliverPendingEmails();
    setInterval(deliverPendingEmails, 30_000).unref();
}

const messagesController = {
    startEmailDelivery,
    getUnreadCount: (_req, res) => {
        const count = getMessages().filter(message => !message.archived_at && message.status === 'unread').length;
        res.set('Cache-Control', 'no-store').json({ ok: true, count });
    },
    // GET /api/messages (Admin only)
    getAll: (_req, res) => {
        const messages = getMessages().filter(message => !message.archived_at);
        messages.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
        res.set('Cache-Control', 'no-store').json({ ok: true, data: messages });
    },

    // GET /api/messages/history (Admin only)
    getHistory: (_req, res) => {
        const messages = getMessages().filter(message => message.archived_at);
        messages.sort((a, b) => new Date(b.archived_at) - new Date(a.archived_at));
        res.set('Cache-Control', 'no-store').json({ ok: true, data: messages });
    },

    // POST /api/messages (Public form submission)
    create: (req, res) => {
        const readText = value => typeof value === 'string' ? value.trim() : '';
        const body = req.body || {};
        const [name, email, phone, subject, message] = ['name', 'email', 'phone', 'subject', 'message'].map(key => readText(body[key]));
        if (!name || name.length > 120 || !isEmailAddress(email) || !message || message.length > 5000 || phone.length > 48 || subject.length > 200) {
            return res.status(400).json({ ok: false, error: 'Periksa nama, alamat email, dan pesan.' });
        }

        const messages = getMessages();
        const newMessage = {
            id: 'msg_' + randomUUID(),
            name,
            email,
            phone: phone || '-',
            subject: subject || 'Pertanyaan Umum',
            message,
            status: 'unread', // 'unread' | 'contacted'
            created_at: new Date().toISOString()
        };
        messages.push(emailConfigured
            ? { ...newMessage, email_delivery: { status: 'pending', attempts: 0, nextAttemptAt: Date.now() } }
            : newMessage);
        saveMessages(messages);

        res.status(201).json({
            ok: true,
            message: 'Terima kasih! Pesan Anda telah kami terima.',
            data: newMessage,
        });
        void deliverPendingEmails();
    },

    // PUT /api/messages/:id/status (mark contacted and move to history)
    updateStatus: (req, res) => {
        const { id } = req.params;
        const { status } = req.body || {};
        const messages = getMessages();
        const message = messages.find(item => item.id === id);

        if (message?.archived_at && message.status === 'contacted' && status === 'contacted') {
            return res.json({ ok: true, message: 'Pesan sudah ada di riwayat', data: message });
        }
        if (!message || message.archived_at) {
            return res.status(404).json({ ok: false, error: 'Pesan tidak ditemukan' });
        }

        const nextStatus = status || (message.status === 'unread' ? 'contacted' : 'unread');
        if (!['unread', 'contacted'].includes(nextStatus)) {
            return res.status(400).json({ ok: false, error: 'Status pesan tidak valid' });
        }
        message.status = nextStatus;
        if (nextStatus === 'contacted') message.archived_at = new Date().toISOString();
        saveMessages(messages);

        res.json({ ok: true, message: 'Status pesan diperbarui', data: message });
    },

    // PUT /api/messages/:id/archive, also used by the existing DELETE route.
    archive: (req, res) => {
        const { id } = req.params;
        const messages = getMessages();
        const message = messages.find(item => item.id === id);

        if (!message) {
            return res.status(404).json({ ok: false, error: 'Pesan tidak ditemukan' });
        }

        if (!message.archived_at) {
            message.archived_at = new Date().toISOString();
            saveMessages(messages);
        }
        res.json({ ok: true, message: 'Pesan dipindahkan ke riwayat', data: message });
    }
};

module.exports = messagesController;
