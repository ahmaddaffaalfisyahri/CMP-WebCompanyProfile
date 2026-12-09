const { readdir, readFile } = require('node:fs/promises');
const path = require('node:path');
const pool = require('./config/db');
const { mediaType } = require('./imageAssets');

const sources = [
    [path.join(__dirname, 'uploads'), '/uploads/'],
    [path.join(__dirname, '../frontend/public'), '/'],
    [path.join(__dirname, '../frontend/src/assets'), '/assets/'],
];

async function importDirectory(client, directory, baseUrl) {
    let count = 0;
    for (const entry of await readdir(directory, { withFileTypes: true })) {
        const filename = path.join(directory, entry.name);
        const url = baseUrl + entry.name;
        if (entry.isDirectory()) {
            count += await importDirectory(client, filename, url + '/');
        } else if (entry.isFile() && mediaType(entry.name)) {
            const insert = `INSERT INTO image_assets (url, content_type, image_data) VALUES ($1, $2, $3)`;
            const conflict = url.startsWith('/uploads/') ? 'DO NOTHING' : `DO UPDATE
                SET content_type = EXCLUDED.content_type, image_data = EXCLUDED.image_data
                WHERE (image_assets.content_type, image_assets.image_data)
                    IS DISTINCT FROM (EXCLUDED.content_type, EXCLUDED.image_data)`;
            const result = await client.query(`${insert} ON CONFLICT (url) ${conflict}`, [url, mediaType(entry.name), await readFile(filename)]);
            count += result.rowCount;
        }
    }
    return count;
}

async function migrate() {
    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        await client.query("SELECT pg_advisory_xact_lock(hashtext('cmp-image-assets-migration'))");
        await client.query(`CREATE TABLE IF NOT EXISTS image_assets (
            url text PRIMARY KEY,
            content_type text NOT NULL,
            image_data bytea
        )`);
        let changed = 0;
        for (const [directory, url] of sources) changed += await importDirectory(client, directory, url);
        const { rows } = await client.query(`SELECT COUNT(*)::integer AS images,
            COALESCE(SUM(octet_length(image_data)), 0)::bigint AS bytes FROM image_assets WHERE image_data IS NOT NULL`);
        await client.query('COMMIT');
        console.log(`${changed} gambar ditambahkan/diperbarui, ${rows[0].images} gambar aktif (${rows[0].bytes} byte).`);
    } catch (error) {
        await client.query('ROLLBACK');
        throw error;
    } finally {
        client.release();
    }
}

migrate().catch(error => {
    console.error('Migrasi gambar gagal:', error.message);
    process.exitCode = 1;
}).finally(() => pool.end());
