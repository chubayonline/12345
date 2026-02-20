const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const db = require('../database');
const { authenticate, requireRole } = require('../middleware/auth');

// Get all tasks (staff sees all, client sees own)
router.get('/', authenticate, (req, res) => {
  let tasks;
  if (req.user.role === 'client') {
    tasks = db.prepare(`
      SELECT t.*, u.name as client_name, u.email as client_email,
             s.name as staff_name
      FROM tasks t
      JOIN users u ON t.client_id = u.id
      LEFT JOIN users s ON t.assigned_to = s.id
      WHERE t.client_id = ?
      ORDER BY t.created_at DESC
    `).all(req.user.id);
  } else {
    tasks = db.prepare(`
      SELECT t.*, u.name as client_name, u.email as client_email,
             s.name as staff_name
      FROM tasks t
      JOIN users u ON t.client_id = u.id
      LEFT JOIN users s ON t.assigned_to = s.id
      ORDER BY t.created_at DESC
    `).all();
  }
  res.json(tasks);
});

// Get single task
router.get('/:id', authenticate, (req, res) => {
  const task = db.prepare(`
    SELECT t.*, u.name as client_name, u.email as client_email,
           u.phone as client_phone, s.name as staff_name
    FROM tasks t
    JOIN users u ON t.client_id = u.id
    LEFT JOIN users s ON t.assigned_to = s.id
    WHERE t.id = ?
  `).get(req.params.id);

  if (!task) return res.status(404).json({ error: 'Task not found' });
  if (req.user.role === 'client' && task.client_id !== req.user.id) {
    return res.status(403).json({ error: 'Access denied' });
  }
  res.json(task);
});

// Create task (client only)
router.post('/', authenticate, requireRole('client'), (req, res) => {
  const { title, service_type, description, priority } = req.body;
  if (!title || !service_type) {
    return res.status(400).json({ error: 'Title and service type are required' });
  }
  const id = uuidv4();
  db.prepare(`
    INSERT INTO tasks (id, client_id, title, service_type, description, priority)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(id, req.user.id, title, service_type, description || null, priority || 'normal');

  const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(id);
  res.status(201).json(task);
});

// Update task (staff: any field; client: description/notes only)
router.put('/:id', authenticate, (req, res) => {
  const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(req.params.id);
  if (!task) return res.status(404).json({ error: 'Task not found' });

  if (req.user.role === 'client') {
    if (task.client_id !== req.user.id) return res.status(403).json({ error: 'Access denied' });
    const { description } = req.body;
    db.prepare('UPDATE tasks SET description = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
      .run(description ?? task.description, req.params.id);
  } else {
    const { status, assigned_to, notes, priority } = req.body;
    db.prepare(`
      UPDATE tasks SET status = ?, assigned_to = ?, notes = ?, priority = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(
      status ?? task.status,
      assigned_to ?? task.assigned_to,
      notes ?? task.notes,
      priority ?? task.priority,
      req.params.id
    );
  }

  const updated = db.prepare('SELECT * FROM tasks WHERE id = ?').get(req.params.id);
  res.json(updated);
});

// Get messages for a task
router.get('/:id/messages', authenticate, (req, res) => {
  const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(req.params.id);
  if (!task) return res.status(404).json({ error: 'Task not found' });
  if (req.user.role === 'client' && task.client_id !== req.user.id) {
    return res.status(403).json({ error: 'Access denied' });
  }

  const messages = db.prepare(`
    SELECT m.*, u.name as sender_name, u.role as sender_role
    FROM messages m
    JOIN users u ON m.sender_id = u.id
    WHERE m.task_id = ?
    ORDER BY m.created_at ASC
  `).all(req.params.id);
  res.json(messages);
});

// Post message
router.post('/:id/messages', authenticate, (req, res) => {
  const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(req.params.id);
  if (!task) return res.status(404).json({ error: 'Task not found' });
  if (req.user.role === 'client' && task.client_id !== req.user.id) {
    return res.status(403).json({ error: 'Access denied' });
  }

  const { content } = req.body;
  if (!content) return res.status(400).json({ error: 'Content is required' });

  const id = uuidv4();
  db.prepare('INSERT INTO messages (id, task_id, sender_id, content) VALUES (?, ?, ?, ?)')
    .run(id, req.params.id, req.user.id, content);

  const message = db.prepare(`
    SELECT m.*, u.name as sender_name, u.role as sender_role
    FROM messages m JOIN users u ON m.sender_id = u.id
    WHERE m.id = ?
  `).get(id);
  res.status(201).json(message);
});

// Get staff list (for assignment)
router.get('/meta/staff', authenticate, requireRole('staff', 'admin'), (req, res) => {
  const staff = db.prepare("SELECT id, name, email FROM users WHERE role = 'staff'").all();
  res.json(staff);
});

module.exports = router;
