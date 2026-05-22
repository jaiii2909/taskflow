const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('../utils/uuid');
const db = require('../db');
const { JWT_SECRET } = require('../middleware');

const COLORS = ['#7c6af7','#4fd1a8','#f7836a','#f7c36a','#a8c4f7','#f7a8d4'];

// POST /api/auth/register
router.post('/register', (req, res) => {
  const { name, email, password, role } = req.body;
  if (!name || !email || !password) return res.status(400).json({ error: 'Name, email and password are required' });
  if (password.length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters' });
  if (!email.includes('@')) return res.status(400).json({ error: 'Invalid email address' });

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email.toLowerCase());
  if (existing) return res.status(409).json({ error: 'Email already registered' });

  const userRole = role === 'Admin' ? 'Admin' : 'Member';
  const hash = bcrypt.hashSync(password, 10);
  const initials = name.trim().split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
  const count = db.prepare('SELECT COUNT(*) as c FROM users').get().c;
  const color = COLORS[count % COLORS.length];
  const id = uuidv4();

  db.prepare('INSERT INTO users (id, name, email, password, role, color, avatar) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .run(id, name.trim(), email.toLowerCase(), hash, userRole, color, initials);

  const user = db.prepare('SELECT id, name, email, role, color, avatar, created_at FROM users WHERE id = ?').get(id);
  const token = jwt.sign({ id: user.id, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
  res.status(201).json({ token, user });
});

// POST /api/auth/login
router.post('/login', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'Email and password are required' });

  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email.toLowerCase());
  if (!user || !bcrypt.compareSync(password, user.password)) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }

  const { password: _, ...safeUser } = user;
  const token = jwt.sign({ id: user.id, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
  res.json({ token, user: safeUser });
});

// GET /api/auth/me
router.get('/me', require('../middleware').auth, (req, res) => {
  const user = db.prepare('SELECT id, name, email, role, color, avatar, created_at FROM users WHERE id = ?').get(req.user.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json(user);
});

module.exports = router;
