const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const db = require('../database');
const { authenticate, requireRole } = require('../middleware/auth');

// Get estimate for a task
router.get('/task/:taskId', authenticate, (req, res) => {
  const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(req.params.taskId);
  if (!task) return res.status(404).json({ error: 'Task not found' });
  if (req.user.role === 'client' && task.client_id !== req.user.id) {
    return res.status(403).json({ error: 'Access denied' });
  }

  const estimate = db.prepare(`
    SELECT e.*, u.name as creator_name
    FROM estimates e
    JOIN users u ON e.created_by = u.id
    WHERE e.task_id = ?
  `).get(req.params.taskId);

  if (!estimate) return res.json(null);

  estimate.items = JSON.parse(estimate.items);
  res.json(estimate);
});

// Create or update estimate (staff only)
router.post('/task/:taskId', authenticate, requireRole('staff', 'admin'), (req, res) => {
  const { items, total_amount, currency } = req.body;
  if (!items || !total_amount) {
    return res.status(400).json({ error: 'Items and total amount required' });
  }

  const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(req.params.taskId);
  if (!task) return res.status(404).json({ error: 'Task not found' });

  const existing = db.prepare('SELECT id FROM estimates WHERE task_id = ?').get(req.params.taskId);

  if (existing) {
    db.prepare(`
      UPDATE estimates SET items = ?, total_amount = ?, currency = ?, status = 'sent', updated_at = CURRENT_TIMESTAMP
      WHERE task_id = ?
    `).run(JSON.stringify(items), total_amount, currency || 'UAH', req.params.taskId);
  } else {
    const id = uuidv4();
    db.prepare(`
      INSERT INTO estimates (id, task_id, created_by, items, total_amount, currency, status)
      VALUES (?, ?, ?, ?, ?, ?, 'sent')
    `).run(id, req.params.taskId, req.user.id, JSON.stringify(items), total_amount, currency || 'UAH');
  }

  // Update task status
  db.prepare("UPDATE tasks SET status = 'estimate_sent', updated_at = CURRENT_TIMESTAMP WHERE id = ?")
    .run(req.params.taskId);

  const estimate = db.prepare('SELECT * FROM estimates WHERE task_id = ?').get(req.params.taskId);
  estimate.items = JSON.parse(estimate.items);
  res.json(estimate);
});

// Client approves or rejects estimate
router.patch('/task/:taskId/respond', authenticate, requireRole('client'), (req, res) => {
  const { action, comment } = req.body;
  if (!['approved', 'rejected'].includes(action)) {
    return res.status(400).json({ error: 'Action must be approved or rejected' });
  }

  const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(req.params.taskId);
  if (!task) return res.status(404).json({ error: 'Task not found' });
  if (task.client_id !== req.user.id) return res.status(403).json({ error: 'Access denied' });

  db.prepare(`
    UPDATE estimates SET status = ?, client_comment = ?, updated_at = CURRENT_TIMESTAMP
    WHERE task_id = ?
  `).run(action, comment || null, req.params.taskId);

  const newTaskStatus = action === 'approved' ? 'estimate_approved' : 'in_progress';
  db.prepare('UPDATE tasks SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
    .run(newTaskStatus, req.params.taskId);

  const estimate = db.prepare('SELECT * FROM estimates WHERE task_id = ?').get(req.params.taskId);
  estimate.items = JSON.parse(estimate.items);
  res.json(estimate);
});

module.exports = router;
