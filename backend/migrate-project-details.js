const pool = require('./config/db');

pool.query(`ALTER TABLE public.projects
    ADD COLUMN IF NOT EXISTS client text,
    ADD COLUMN IF NOT EXISTS scope jsonb`)
    .then(() => console.log('Kolom klien dan lingkup proyek tersedia.'))
    .catch(error => {
        console.error('Migrasi detail proyek gagal:', error.message);
        process.exitCode = 1;
    })
    .finally(() => pool.end());
