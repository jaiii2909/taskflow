const router = require('express').Router();
const bcrypt = require('bcryptjs');
const db = require('../db');
const { auth, adminOnly } = require('../middleware');

// GET /api/users — all users (for assigning tasks, managing members)
router.get('/', auth, (req, res) => {
  const users = db.prepare('SELECT id, name, email, role, color, avatar, created_at FROM users ORDER BY name').all();
  res.json(users);
});

// GET /api/users/:id
router.get('/:id', auth, (req, res) => {
  const user = db.prepare('SELECT id, name, email, role, color, avatar, created_at FROM users WHERE id = ?').get(req.params.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json(user);
});

// PUT /api/users/:id/role — admin only
router.put('/:id/role', auth, adminOnly, (req, res) => {
  const { role } = req.body;
  if (!['Admin', 'Member'].includes(role)) return res.status(400).json({ error: 'Role must be Admin or Member' });
  if (req.params.id === req.user.id) return res.status(400).json({ error: 'Cannot change your own role' });

  db.prepare('UPDATE users SET role = ? WHERE id = ?').run(role, req.params.id);
  const user = db.prepare('SELECT id, name, email, role, color, avatar FROM users WHERE id = ?').get(req.params.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json(user);
});

// DELETE /api/users/:id — admin only
router.delete('/:id', auth, adminOnly, (req, res) => {
  if (req.params.id === req.user.id) return res.status(400).json({ error: 'Cannot delete yourself' });
  const user = db.prepare('SELECT id FROM users WHERE id = ?').get(req.params.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  db.prepare('DELETE FROM users WHERE id = ?').run(req.params.id);
  res.json({ message: 'User deleted' });
});

// GET /api/users/stats/dashboard — dashboard summary for current user
router.get('/stats/dashboard', auth, (req, res) => {
  const uid = req.user.id;
  const isAdmin = req.user.role === 'Admin';

  const projectCount = isAdmin
    ? db.prepare('SELECT COUNT(*) as c FROM projects').get().c
    : db.prepare('SELECT COUNT(*) as c FROM project_members WHERE user_id = ?').get(uid).c;

  const taskQuery = isAdmin
    ? 'SELECT status, due_date FROM tasks'
    : 'SELECT status, due_date FROM tasks WHERE project_id IN (SELECT project_id FROM project_members WHERE user_id = ?)';
  const tasks = isAdmin ? db.prepare(taskQuery).all() : db.prepare(taskQuery).all(uid);

  const today = new Date().toISOString().split('T')[0];
  const stats = {
    projects: projectCount,
    tasks: {
      total: tasks.length,
      todo: tasks.filter(t => t.status === 'todo').length,
      in_progress: tasks.filter(t => t.status === 'in-progress').length,
      done: tasks.filter(t => t.status === 'done').length,
      overdue: tasks.filter(t => t.due_date && t.due_date < today && t.status !== 'done').length,
    }
  };
  res.json(stats);
});

module.exports = router;
