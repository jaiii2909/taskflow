const router = require('express').Router();
const { v4: uuidv4 } = require('../utils/uuid');
const db = require('../db');
const { auth } = require('../middleware');

function getTaskFull(taskId) {
  return db.prepare(`
    SELECT t.*,
      u.name as assignee_name, u.color as assignee_color, u.avatar as assignee_avatar,
      p.name as project_name, p.color as project_color
    FROM tasks t
    LEFT JOIN users u ON t.assignee_id = u.id
    LEFT JOIN projects p ON t.project_id = p.id
    WHERE t.id = ?
  `).get(taskId);
}

function canAccessProject(projectId, userId, role) {
  if (role === 'Admin') return true;
  return !!db.prepare('SELECT 1 FROM project_members WHERE project_id = ? AND user_id = ?').get(projectId, userId);
}

// GET /api/tasks — my tasks or all (admin)
router.get('/', auth, (req, res) => {
  const { projectId, status, priority, assigneeId } = req.query;
  let query = `
    SELECT t.*,
      u.name as assignee_name, u.color as assignee_color, u.avatar as assignee_avatar,
      p.name as project_name, p.color as project_color
    FROM tasks t
    LEFT JOIN users u ON t.assignee_id = u.id
    LEFT JOIN projects p ON t.project_id = p.id
  `;
  const conditions = [];
  const params = [];

  if (req.user.role !== 'Admin') {
    conditions.push('t.project_id IN (SELECT project_id FROM project_members WHERE user_id = ?)');
    params.push(req.user.id);
  }
  if (projectId) { conditions.push('t.project_id = ?'); params.push(projectId); }
  if (status) { conditions.push('t.status = ?'); params.push(status); }
  if (priority) { conditions.push('t.priority = ?'); params.push(priority); }
  if (assigneeId) { conditions.push('t.assignee_id = ?'); params.push(assigneeId); }

  if (conditions.length) query += ' WHERE ' + conditions.join(' AND ');
  query += ' ORDER BY t.created_at DESC';

  res.json(db.prepare(query).all(...params));
});

// POST /api/tasks
router.post('/', auth, (req, res) => {
  const { title, description, projectId, assigneeId, status, priority, dueDate } = req.body;
  if (!title?.trim()) return res.status(400).json({ error: 'Task title is required' });
  if (!projectId) return res.status(400).json({ error: 'Project is required' });

  if (!canAccessProject(projectId, req.user.id, req.user.role)) {
    return res.status(403).json({ error: 'Access denied to this project' });
  }
  const project = db.prepare('SELECT id FROM projects WHERE id = ?').get(projectId);
  if (!project) return res.status(404).json({ error: 'Project not found' });

  const id = uuidv4();
  db.prepare(`
    INSERT INTO tasks (id, title, description, status, priority, due_date, project_id, assignee_id, created_by)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(id, title.trim(), description || '', status || 'todo', priority || 'med',
    dueDate || null, projectId, assigneeId || null, req.user.id);

  res.status(201).json(getTaskFull(id));
});

// PUT /api/tasks/:id
router.put('/:id', auth, (req, res) => {
  const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(req.params.id);
  if (!task) return res.status(404).json({ error: 'Task not found' });

  const isOwner = task.created_by === req.user.id || task.assignee_id === req.user.id;
  if (req.user.role !== 'Admin' && !isOwner) {
    return res.status(403).json({ error: 'Access denied' });
  }
  const { title, description, status, priority, dueDate, assigneeId, projectId } = req.body;
  if (!title?.trim()) return res.status(400).json({ error: 'Task title is required' });

  db.prepare(`
    UPDATE tasks SET title=?, description=?, status=?, priority=?, due_date=?, assignee_id=?, project_id=?, updated_at=datetime('now')
    WHERE id=?
  `).run(title.trim(), description || '', status || task.status, priority || task.priority,
    dueDate || null, assigneeId || null, projectId || task.project_id, req.params.id);

  res.json(getTaskFull(req.params.id));
});

// PATCH /api/tasks/:id/status — quick status toggle
router.patch('/:id/status', auth, (req, res) => {
  const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(req.params.id);
  if (!task) return res.status(404).json({ error: 'Task not found' });
  if (!canAccessProject(task.project_id, req.user.id, req.user.role)) {
    return res.status(403).json({ error: 'Access denied' });
  }
  const { status } = req.body;
  const valid = ['todo', 'in-progress', 'done'];
  if (!valid.includes(status)) return res.status(400).json({ error: 'Invalid status' });

  db.prepare("UPDATE tasks SET status=?, updated_at=datetime('now') WHERE id=?").run(status, req.params.id);
  res.json(getTaskFull(req.params.id));
});

// DELETE /api/tasks/:id
router.delete('/:id', auth, (req, res) => {
  const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(req.params.id);
  if (!task) return res.status(404).json({ error: 'Task not found' });

  const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(task.project_id);
  const canDelete = req.user.role === 'Admin' || task.created_by === req.user.id || project?.owner_id === req.user.id;
  if (!canDelete) return res.status(403).json({ error: 'Access denied' });

  db.prepare('DELETE FROM tasks WHERE id = ?').run(req.params.id);
  res.json({ message: 'Task deleted' });
});

module.exports = router;
