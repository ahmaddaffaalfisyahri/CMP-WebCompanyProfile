const { randomBytes, randomUUID, scrypt, timingSafeEqual } = require('node:crypto');
const { promisify } = require('node:util');
const pool = require('./config/db');

const deriveKey = promisify(scrypt);
const keyLength = 32;
const parameters = { N: 2 ** 15, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };
const hashFormat = 'scrypt-32768-8-3';

async function hashPassword(password) {
    const salt = randomBytes(16);
    const key = await deriveKey(password, salt, keyLength, parameters);
    return `${hashFormat}$${salt.toString('hex')}$${key.toString('hex')}`;
}

async function matchesPassword(password, hash) {
    const [format, salt, digest] = hash.split('$');
    if (format !== hashFormat || !/^[a-f0-9]{32}$/.test(salt) || !/^[a-f0-9]{64}$/.test(digest)) return false;
    const key = await deriveKey(password, Buffer.from(salt, 'hex'), keyLength, parameters);
    return timingSafeEqual(key, Buffer.from(digest, 'hex'));
}

async function readAccount() {
    const { rows } = await pool.query('SELECT username, password_hash, session_version FROM admin_users WHERE id = 1');
    return rows[0];
}

async function readSessionAccount(username, version) {
    const { rows } = await pool.query(`SELECT username, session_version FROM admin_users
        WHERE id = 1 AND username = $1 AND session_version = $2`, [username, version]);
    return rows[0];
}

async function updateAccount(username, passwordHash, previousVersion) {
    const { rows } = await pool.query(`UPDATE admin_users
        SET username = $1, password_hash = COALESCE($2, password_hash), session_version = $3
        WHERE id = 1 AND session_version = $4 RETURNING username, session_version`,
    [username, passwordHash, randomUUID(), previousVersion]);
    return rows[0];
}

module.exports = { hashPassword, matchesPassword, readAccount, readSessionAccount, updateAccount };
