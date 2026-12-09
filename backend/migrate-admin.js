const { randomUUID } = require('node:crypto');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const pool = require('./config/db');
const { hashPassword } = require('./adminAccount');

function readLegacyCredentials() {
    let source = '';
    try {
        source = readFileSync(path.join(__dirname, '.env'), 'utf8');
    } catch (error) {
        if (error.code !== 'ENOENT') throw error;
    }
    const username = source.match(/^ADMIN_USER=(.*)$/m)?.[1];
    const password = source.match(/^ADMIN_PASSWORD=(.*)$/m)?.[1];
    return {
        username: username ? username.trim() : process.env.ADMIN_USER || 'cmp',
        password: password ? password.trim() : process.env.ADMIN_PASSWORD,
    };
}

async function migrate() {
    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        await client.query("SELECT pg_advisory_xact_lock(hashtext('cmp-admin-account-migration'))");
        await client.query(`CREATE TABLE IF NOT EXISTS admin_users (
            id smallint PRIMARY KEY CHECK (id = 1),
            username text NOT NULL,
            password_hash text NOT NULL,
            session_version uuid NOT NULL
        )`);
        const account = await client.query('SELECT id FROM admin_users WHERE id = 1');
        if (!account.rowCount) {
            const { username, password } = readLegacyCredentials();
            if (!username?.trim() || !password) throw new Error('Isi ADMIN_USER dan ADMIN_PASSWORD sebelum migrasi pertama.');
            await client.query(`INSERT INTO admin_users (id, username, password_hash, session_version)
                VALUES (1, $1, $2, $3)`, [username, await hashPassword(password), randomUUID()]);
        }
        await client.query('COMMIT');
        console.log(account.rowCount ? 'Akun admin sudah ada di PostgreSQL.' : 'Akun admin berhasil dipindahkan ke PostgreSQL.');
    } catch (error) {
        await client.query('ROLLBACK');
        throw error;
    } finally {
        client.release();
    }
}

migrate().catch(error => {
    console.error('Migrasi akun admin gagal:', error.message);
    process.exitCode = 1;
}).finally(() => pool.end());
