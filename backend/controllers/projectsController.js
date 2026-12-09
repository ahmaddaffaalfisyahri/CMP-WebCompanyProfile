const pool = require('../config/db');

function validProjectDetails(client, scope) {
    return (client == null || (typeof client === 'string' && client.length <= 200)) &&
        (scope === undefined || (Array.isArray(scope) && scope.length <= 50 &&
            scope.every(item => typeof item === 'string' && item.trim() && item.length <= 500)));
}

/**
 * Controller untuk mengelola CRUD portfolio project
 */
const projectsController = {
    // GET /api/projects
    getAllProjects: async (_req, res) => {
        try {
            const result = await pool.query(
                'SELECT * FROM projects ORDER BY created_at DESC'
            );
            res.json(result.rows);
        } catch (err) {
            console.error('Error getAllProjects:', err);
            res.status(500).json({ error: 'Failed to fetch projects' });
        }
    },

    // GET /api/projects/:id
    getProjectById: async (req, res) => {
        try {
            const result = await pool.query(
                'SELECT * FROM projects WHERE id = $1',
                [req.params.id]
            );
            if (result.rows.length === 0) {
                return res.status(404).json({ error: 'Project not found' });
            }
            res.json(result.rows[0]);
        } catch (err) {
            console.error('Error getProjectById:', err);
            res.status(500).json({ error: 'Failed to fetch project' });
        }
    },

    // POST /api/projects
    createProject: async (req, res) => {
        const { category, title, description, tag, images = [], client, scope } = req.body;

        if (!category || !title) {
            return res.status(400).json({ error: 'category and title are required' });
        }
        if (!validProjectDetails(client, scope)) return res.status(400).json({ error: 'Periksa nama klien dan lingkup pekerjaan.' });

        try {
            const result = await pool.query(
                `INSERT INTO projects (category, title, description, tag, images, client, scope)
                 VALUES ($1, $2, $3, $4, $5, $6, $7)
                 RETURNING *`,
                [category, title, description, tag, JSON.stringify(images), client, scope === undefined ? null : JSON.stringify(scope)]
            );
            res.status(201).json(result.rows[0]);
        } catch (err) {
            console.error('Error createProject:', err);
            res.status(500).json({ error: 'Failed to create project' });
        }
    },

    // PUT /api/projects/:id
    updateProject: async (req, res) => {
        const { category, title, description, tag, images, client, scope } = req.body;
        if (!validProjectDetails(client, scope)) return res.status(400).json({ error: 'Periksa nama klien dan lingkup pekerjaan.' });

        try {
            const result = await pool.query(
                `UPDATE projects
                 SET category    = COALESCE($1, category),
                     title       = COALESCE($2, title),
                     description = COALESCE($3, description),
                     tag         = COALESCE($4, tag),
                     images      = COALESCE($5, images),
                     client      = CASE WHEN $6::boolean THEN $7::text ELSE client END,
                     scope       = COALESCE($8::jsonb, scope),
                     updated_at  = NOW()
                 WHERE id = $9
                 RETURNING *`,
                [
                    category,
                    title,
                    description,
                    tag,
                    images !== undefined ? JSON.stringify(images) : undefined,
                    client !== undefined,
                    client,
                    scope === undefined ? null : JSON.stringify(scope),
                    req.params.id
                ]
            );
            if (result.rows.length === 0) {
                return res.status(404).json({ error: 'Project not found' });
            }
            res.json(result.rows[0]);
        } catch (err) {
            console.error('Error updateProject:', err);
            res.status(500).json({ error: 'Failed to update project' });
        }
    },

    // DELETE /api/projects/:id
    deleteProject: async (req, res) => {
        try {
            const result = await pool.query(
                'DELETE FROM projects WHERE id = $1 RETURNING *',
                [req.params.id]
            );
            if (result.rows.length === 0) {
                return res.status(404).json({ error: 'Project not found' });
            }
            res.json({ message: 'Project deleted', project: result.rows[0] });
        } catch (err) {
            console.error('Error deleteProject:', err);
            res.status(500).json({ error: 'Failed to delete project' });
        }
    }
};

module.exports = projectsController;
