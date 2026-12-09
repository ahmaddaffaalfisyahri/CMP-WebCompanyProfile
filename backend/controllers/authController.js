const { createToken } = require('../middleware/auth');
const { hashPassword, matchesPassword, readAccount, updateAccount } = require('../adminAccount');

function adminProfile(username) {
    return { username, role: 'admin', name: 'CMP Administrator' };
}

module.exports = {
    async login(req, res) {
        const { username, password } = req.body || {};
        if (typeof username !== 'string' || !username.trim() || typeof password !== 'string' || !password) {
            return res.status(400).json({ ok: false, error: 'Username dan password wajib diisi' });
        }

        try {
            const account = await readAccount();
            if (!account || !process.env.AUTH_SECRET) {
                return res.status(503).json({ ok: false, error: 'Konfigurasi autentikasi admin belum lengkap' });
            }
            if (username.trim() !== account.username || !await matchesPassword(password, account.password_hash)) {
                return res.status(401).json({ ok: false, error: 'Username atau password yang Anda masukkan salah' });
            }
            res.json({
                ok: true,
                message: 'Login berhasil! Selamat datang di CMP Admin Portal.',
                token: createToken(account),
                user: adminProfile(account.username),
            });
        } catch (error) {
            console.error('Gagal membaca akun admin:', error.code || error.name);
            res.status(503).json({ ok: false, error: 'Layanan akun admin belum tersedia' });
        }
    },

    getProfile(req, res) {
        res.json({ ok: true, user: adminProfile(req.adminAccount.username) });
    },

    async updateProfile(req, res) {
        const { currentPassword, newUsername, newPassword } = req.body || {};
        const updatedUsername = newUsername == null ? req.adminAccount.username : String(newUsername).trim();
        const updatedPassword = newPassword == null ? '' : String(newPassword).trim();
        if (!updatedUsername) return res.status(400).json({ ok: false, error: 'Username tidak boleh kosong' });
        if (newPassword && updatedPassword.length < 5) {
            return res.status(400).json({ ok: false, error: 'Password baru minimal harus 5 karakter' });
        }

        try {
            const account = await readAccount();
            const conflict = { ok: false, error: 'Akun sudah berubah. Silakan masuk kembali.' };
            if (account?.session_version !== req.adminAccount.session_version) return res.status(409).json(conflict);
            if (typeof currentPassword !== 'string' || !currentPassword || !await matchesPassword(currentPassword, account.password_hash)) {
                return res.status(400).json({ ok: false, error: 'Password saat ini yang Anda masukkan salah' });
            }

            const passwordHash = updatedPassword ? await hashPassword(updatedPassword) : null;
            const updated = await updateAccount(updatedUsername, passwordHash, account.session_version);
            if (!updated) return res.status(409).json(conflict);
            res.json({
                ok: true,
                message: 'Profil dan kredensial admin berhasil diperbarui!',
                token: createToken(updated),
                user: adminProfile(updated.username),
            });
        } catch (error) {
            console.error('Gagal memperbarui akun admin:', error.code || error.name);
            res.status(500).json({ ok: false, error: 'Gagal menyimpan perubahan ke server' });
        }
    },

    logout(_req, res) {
        res.json({ ok: true, message: 'Anda telah berhasil logout' });
    },
};
