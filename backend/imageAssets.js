const path = require('node:path');
const pool = require('./config/db');

const mediaTypes = {
    '.avif': 'image/avif',
    '.gif': 'image/gif',
    '.ico': 'image/x-icon',
    '.jpeg': 'image/jpeg',
    '.jpg': 'image/jpeg',
    '.png': 'image/png',
    '.svg': 'image/svg+xml',
    '.webp': 'image/webp',
};

function mediaType(filename) {
    return mediaTypes[path.extname(filename).toLowerCase()];
}

async function findImage(url, columns) {
    try {
        const { rows } = await pool.query(`SELECT ${columns} FROM image_assets WHERE url = $1`, [url]);
        return rows[0];
    } catch (error) {
        if (error.code !== '42P01') throw error;
        return undefined;
    }
}

function serveImage(prefix) {
    return async (req, res, next) => {
        if (!['GET', 'HEAD'].includes(req.method)) return next();
        try {
            const image = await findImage(prefix + decodeURIComponent(req.path), 'content_type, image_data');
            if (!image) return next();
            if (!image.image_data) return res.sendStatus(404);
            res.set('X-Content-Type-Options', 'nosniff');
            if (image.content_type === 'image/svg+xml') res.set('Content-Security-Policy', 'sandbox');
            res.type(image.content_type).send(image.image_data);
        } catch (error) {
            if (error instanceof URIError) return res.sendStatus(400);
            next(error);
        }
    };
}

async function uploadState(url) {
    const image = await findImage(url, 'image_data IS NOT NULL AS active');
    return image?.active;
}

module.exports = { mediaType, serveImage, uploadState };
