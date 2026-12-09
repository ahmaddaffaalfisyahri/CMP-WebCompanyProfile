const express = require('express');
const multer = require('multer');
const path = require('path');
const router = express.Router();
const uploadController = require('../controllers/uploadController');
const { requireAuth } = require('../middleware/auth');
const { mediaType } = require('../imageAssets');

// ── Multer Storage Config ─────────────────────────────────────────────────────
const fileFilter = (_req, file, cb) => {
    const allowed = /^\.(jpe?g|png|webp|gif)$/i;
    const ok = allowed.test(path.extname(file.originalname)) && mediaType(file.originalname) === file.mimetype;
    ok ? cb(null, true) : cb(new Error('Only image files are allowed'));
};

const upload = multer({ storage: multer.memoryStorage(), fileFilter, limits: { fileSize: 10 * 1024 * 1024 } }); // 10 MB per file

// ── Routes ────────────────────────────────────────────────────────────────────
router.post('/', requireAuth, upload.array('images', 20), uploadController.uploadFiles);
router.delete('/', requireAuth, uploadController.deleteFile);

module.exports = router;
