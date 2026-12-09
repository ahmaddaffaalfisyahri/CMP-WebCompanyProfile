const { randomUUID } = require('node:crypto');
const path = require('node:path');
const pool = require('../config/db');
const { mediaType } = require('../imageAssets');

module.exports = {
    async uploadFiles(req, res, next) {
        if (!req.files?.length) return res.status(400).json({ error: 'No files uploaded' });

        let client;
        try {
            client = await pool.connect();
            await client.query('BEGIN');
            const urls = [];
            for (const file of req.files) {
                const url = `/uploads/${randomUUID()}${path.extname(file.originalname).toLowerCase()}`;
                await client.query('INSERT INTO image_assets (url, content_type, image_data) VALUES ($1, $2, $3)',
                    [url, mediaType(url), file.buffer]);
                urls.push(url);
            }
            await client.query('COMMIT');
            res.json({ urls });
        } catch (error) {
            if (client) await client.query('ROLLBACK').catch(() => {});
            next(error);
        } finally {
            client?.release();
        }
    },

    async deleteFile(req, res, next) {
        const { filename } = req.body || {};
        if (typeof filename !== 'string' || !/^[\w.-]+\.(jpe?g|png|webp|gif)$/i.test(filename)) {
            return res.status(400).json({ error: 'Invalid image filename' });
        }
        try {
            const { rowCount } = await pool.query(`UPDATE image_assets SET image_data = NULL
                WHERE url = $1 AND image_data IS NOT NULL`, [`/uploads/${filename}`]);
            if (!rowCount) return res.status(404).json({ error: 'File not found' });
            res.json({ message: 'File deleted', filename });
        } catch (error) {
            next(error);
        }
    },
};
