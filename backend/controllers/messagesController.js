const fs = require('fs');
const path = require('path');
const { randomUUID } = require('node:crypto');
const { emailConfigured, isEmailAddress, sendContactEmail, sendReplyEmail } = require('../contactEmail');

const MESSAGES_FILE = path.join(__dirname, '..', 'data', 'messages.json');
const emailRetryDelays = [60_000, 300_000, 1_800_000];
let deliveringEmail = false;
const messageStatuses = ['unread', 'contacted', 'resolved'];
const readText = value => typeof value === 'string' ? value.trim() : '';
const queueEntry = () => ({ status: 'pending', attempts: 0, nextAttemptAt: Date.now() });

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
        const pending = getMessages().flatMap(message => [
            { message, delivery: message.email_delivery },
            ...(message.replies || []).map(reply => ({ message, reply, delivery: reply })),
        ]).filter(item => item.delivery?.status === 'pending' && item.delivery.nextAttemptAt <= Date.now());
        for (const { message, reply, delivery: previousDelivery } of pending) {
            let delivery;
            try {
                if (reply) await sendReplyEmail(message, reply);
                else await sendContactEmail(message);
                delivery = { status: 'sent', sent_at: new Date().toISOString() };
            } catch (error) {
                const attempts = previousDelivery.attempts + 1;
                const retryDelay = emailRetryDelays[attempts - 1];
                delivery = retryDelay ? { status: 'pending', attempts, nextAttemptAt: Date.now() + retryDelay } : { status: 'failed' };
                console.warn('Pengiriman email kontak CMP gagal:', error.code || error.name);
            }
            const messages = getMessages();
            const current = messages.find(item => item.id === message.id);
            if (!current) continue;
            if (reply) {
                const savedReply = current.replies.find(item => item.id === reply.id);
                Object.assign(savedReply, delivery);
                if (delivery.status === 'sent' && current.status !== 'resolved') {
                    current.status = 'contacted';
                    current.archived_at ||= delivery.sent_at;
                }
            } else {
                current.email_delivery = delivery;
            }
            saveMessages(messages);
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
        const messages = getMessages();
        const count = messages.filter(message => !message.archived_at && message.status === 'unread').length;
        res.set('Cache-Control', 'no-store').json({ ok: true, count, latestMessageId: messages.at(-1)?.id ?? null });
    },
    // GET /api/messages (Admin only)
    getAll: (_req, res) => {
        const messages = getMessages().filter(message => !message.archived_at);
        messages.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
        res.set('Cache-Control', 'no-store').json({ ok: true, data: messages, emailAvailable: emailConfigured });
    },

    // GET /api/messages/history (Admin only)
    getHistory: (_req, res) => {
        const messages = getMessages().filter(message => message.archived_at);
        messages.sort((a, b) => new Date(b.archived_at) - new Date(a.archived_at));
        res.set('Cache-Control', 'no-store').json({ ok: true, data: messages, emailAvailable: emailConfigured });
    },

    // POST /api/messages (Public form submission)
    create: (req, res) => {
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
            status: 'unread',
            created_at: new Date().toISOString()
        };
        messages.push(emailConfigured
            ? { ...newMessage, email_delivery: queueEntry() }
            : newMessage);
        saveMessages(messages);

        res.status(201).json({
            ok: true,
            message: 'Terima kasih telah menghubungi PT Cipta Maju Persada. Pesan Anda telah kami terima dan tim kami akan membalasnya sesegera mungkin.',
            data: newMessage,
        });
        void deliverPendingEmails();
    },

    // PUT /api/messages/:id/status (contact, complete or reopen)
    updateStatus: (req, res) => {
        const { id } = req.params;
        const { status, confirmedEmailSent } = req.body || {};
        const messages = getMessages();
        const message = messages.find(item => item.id === id);

        if (!message || (message.archived_at && !status)) {
            return res.status(404).json({ ok: false, error: 'Pesan tidak ditemukan' });
        }

        const nextStatus = status || (message.status === 'unread' ? 'contacted' : 'unread');
        if (!messageStatuses.includes(nextStatus)) {
            return res.status(400).json({ ok: false, error: 'Status pesan tidak valid' });
        }
        if (nextStatus === 'resolved' && confirmedEmailSent !== true && !['contacted', 'resolved'].includes(message.status)) {
            return res.status(409).json({ ok: false, error: 'Tandai pesan sudah dihubungi sebelum menyelesaikannya.' });
        }
        message.status = nextStatus;
        if (nextStatus === 'unread') {
            delete message.archived_at;
        } else {
            message.archived_at ||= new Date().toISOString();
        }
        saveMessages(messages);

        const unreadCount = messages.filter(item => !item.archived_at && item.status === 'unread').length;
        res.json({ ok: true, message: 'Status pesan diperbarui', data: message, unreadCount });
    },

    queueReply: (req, res) => {
        if (!emailConfigured) return res.status(503).json({ ok: false, error: 'SMTP kantor belum aktif.' });
        const { requestId, subject: inputSubject, text: inputText } = req.body || {};
        const subject = readText(inputSubject);
        const text = readText(inputText);
        if (typeof requestId !== 'string' || !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(requestId) ||
            !subject || subject.length > 160 || /[\r\n]/.test(subject) || !text || text.length > 5000) {
            return res.status(400).json({ ok: false, error: 'Periksa subjek dan isi balasan.' });
        }
        const messages = getMessages();
        const message = messages.find(item => item.id === req.params.id);
        if (!message) return res.status(404).json({ ok: false, error: 'Pesan tidak ditemukan.' });
        if (!isEmailAddress(message.email)) return res.status(400).json({ ok: false, error: 'Alamat email pengirim tidak valid.' });
        const replies = message.replies ||= [];
        if (replies.some(reply => reply.id === requestId)) return res.status(202).json({ ok: true, data: message });
        if (replies.some(reply => reply.status === 'pending')) {
            return res.status(409).json({ ok: false, error: 'Balasan sebelumnya masih dalam antrean.' });
        }
        replies.push({ id: requestId, subject, text, created_at: new Date().toISOString(), ...queueEntry() });
        saveMessages(messages);
        res.status(202).json({ ok: true, data: message });
        void deliverPendingEmails();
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
