const fs = require('fs');
const path = require('path');
const { randomUUID } = require('node:crypto');

const MESSAGES_FILE = path.join(__dirname, '..', 'data', 'messages.json');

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

const messagesController = {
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
        const { name, email, phone, subject, message } = req.body || {};
        if (!name || !email || !message) {
            return res.status(400).json({ ok: false, error: 'Nama, email, dan pesan wajib diisi.' });
        }

        const messages = getMessages();
        const newMessage = {
            id: 'msg_' + Date.now() + '_' + Math.round(Math.random() * 1e4),
            name: String(name).trim(),
            email: String(email).trim(),
            phone: phone ? String(phone).trim() : '-',
            subject: subject ? String(subject).trim() : 'Pertanyaan Umum',
            message: String(message).trim(),
            status: 'unread', // 'unread' | 'contacted'
            created_at: new Date().toISOString()
        };

        messages.push(newMessage);
        saveMessages(messages);

        res.status(201).json({
            ok: true,
            message: 'Terima kasih! Pesan Anda telah kami terima.',
            data: newMessage
        });
    },

    // PUT /api/messages/:id/status (Admin toggle status)
    updateStatus: (req, res) => {
        const { id } = req.params;
        const { status } = req.body;
        const messages = getMessages();
        const idx = messages.findIndex(m => m.id === id && !m.archived_at);

        if (idx === -1) {
            return res.status(404).json({ ok: false, error: 'Pesan tidak ditemukan' });
        }

        messages[idx].status = status || (messages[idx].status === 'unread' ? 'contacted' : 'unread');
        saveMessages(messages);

        res.json({ ok: true, message: 'Status pesan diperbarui', data: messages[idx] });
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
