const router = require('express').Router();
const { v4: uuidv4 } = require('../utils/uuid');
const db = require('../db');
const { auth } = require('../middleware');

// Helper: check if user is member of project
function isMember(projectId, userId) {
  return !!db.prepare('SELECT 1 FROM project_members WHERE project_id = ? AND user_id = ?').get(projectId, userId);
}

// Helper: get full project with members + task stats
function getProjectFull(projectId) {
  const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(projectId);
  if (!project) return null;
  project.members = db.prepare(`
    SELECT u.id, u.name, u.email, u.role, u.color, u.avatar
    FROM project_members pm JOIN users u ON pm.user_id = u.id
    WHERE pm.project_id = ?
  `).all(projectId);
  const stats = db.prepare(`
    SELECT
      COUNT(*) as total,
      SUM(CASE WHEN status='done' THEN 1 ELSE 0 END) as done,
      SUM(CASE WHEN status='in-progress' THEN 1 ELSE 0 END) as in_progress,
      SUM(CASE WHEN status='todo' THEN 1 ELSE 0 END) as todo
    FROM tasks WHERE project_id = ?
  `).get(projectId);
  project.task_stats = stats;
  return project;
}

// GET /api/projects
router.get('/', auth, (req, res) => {
  let projects;
  if (req.user.role === 'Admin') {
    projects = db.prepare('SELECT * FROM projects ORDER BY created_at DESC').all();
  } else {
    projects = db.prepare(`
      SELECT p.* FROM projects p
      JOIN project_members pm ON p.id = pm.project_id
      WHERE pm.user_id = ?
      ORDER BY p.created_at DESC
    `).all(req.user.id);
  }
  const result = projects.map(p => getProjectFull(p.id));
  res.json(result);
});

// POST /api/projects
router.post('/', auth, (req, res) => {
  const { name, description, color } = req.body;
  if (!name?.trim()) return res.status(400).json({ error: 'Project name is required' });

  const id = uuidv4();
  db.prepare('INSERT INTO projects (id, name, description, color, owner_id) VALUES (?, ?, ?, ?, ?)')
    .run(id, name.trim(), description || '', color || '#7c6af7', req.user.id);
  db.prepare('INSERT INTO project_members (project_id, user_id) VALUES (?, ?)').run(id, req.user.id);

  res.status(201).json(getProjectFull(id));
});

// GET /api/projects/:id
router.get('/:id', auth, (req, res) => {
  const project = getProjectFull(req.params.id);
  if (!project) return res.status(404).json({ error: 'Project not found' });
  if (req.user.role !== 'Admin' && !isMember(req.params.id, req.user.id)) {
    return res.status(403).json({ error: 'Access denied' });
  }
  res.json(project);
});

// PUT /api/projects/:id
router.put('/:id', auth, (req, res) => {
  const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(req.params.id);
  if (!project) return res.status(404).json({ error: 'Project not found' });
  if (req.user.role !== 'Admin' && project.owner_id !== req.user.id) {
    return res.status(403).json({ error: 'Only the project owner or admin can edit' });
  }
  const { name, description, color } = req.body;
  if (!name?.trim()) return res.status(400).json({ error: 'Project name is required' });

  db.prepare('UPDATE projects SET name = ?, description = ?, color = ? WHERE id = ?')
    .run(name.trim(), description || '', color || project.color, req.params.id);
  res.json(getProjectFull(req.params.id));
});

// DELETE /api/projects/:id
router.delete('/:id', auth, (req, res) => {
  const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(req.params.id);
  if (!project) return res.status(404).json({ error: 'Project not found' });
  if (req.user.role !== 'Admin' && project.owner_id !== req.user.id) {
    return res.status(403).json({ error: 'Only the project owner or admin can delete' });
  }
  db.prepare('DELETE FROM projects WHERE id = ?').run(req.params.id);
  res.json({ message: 'Project deleted' });
});

// PUT /api/projects/:id/members
router.put('/:id/members', auth, (req, res) => {
  const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(req.params.id);
  if (!project) return res.status(404).json({ error: 'Project not found' });
  if (req.user.role !== 'Admin' && project.owner_id !== req.user.id) {
    return res.status(403).json({ error: 'Only the project owner or admin can manage members' });
  }
  let { memberIds } = req.body;
  if (!Array.isArray(memberIds)) return res.status(400).json({ error: 'memberIds must be an array' });
  if (!memberIds.includes(project.owner_id)) memberIds.push(project.owner_id);

  const updateMembers = db.transaction(() => {
    db.prepare('DELETE FROM project_members WHERE project_id = ?').run(req.params.id);
    for (const uid of memberIds) {
      const exists = db.prepare('SELECT id FROM users WHERE id = ?').get(uid);
      if (exists) db.prepare('INSERT INTO project_members (project_id, user_id) VALUES (?, ?)').run(req.params.id, uid);
    }
  });
  updateMembers();
  res.json(getProjectFull(req.params.id));
});

module.exports = router;
