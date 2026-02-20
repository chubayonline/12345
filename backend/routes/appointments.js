const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const db = require('../database');
const { authenticate, requireRole } = require('../middleware/auth');

// Generate available slots for next 30 days (staff helper)
router.post('/slots/generate', authenticate, requireRole('staff', 'admin'), (req, res) => {
  const { dates, times } = req.body;
  const stmt = db.prepare(`
    INSERT OR IGNORE INTO available_slots (id, date, time) VALUES (?, ?, ?)
  `);
  const insertMany = db.transaction((dates, times) => {
    for (const date of dates) {
      for (const time of times) {
        stmt.run(uuidv4(), date, time);
      }
    }
  });
  insertMany(dates, times);
  res.json({ success: true });
});

// Get available slots
router.get('/slots', authenticate, (req, res) => {
  const { date } = req.query;
  let slots;
  if (date) {
    slots = db.prepare('SELECT * FROM available_slots WHERE date = ? AND is_booked = 0 ORDER BY time').all(date);
  } else {
    slots = db.prepare(`
      SELECT * FROM available_slots WHERE is_booked = 0 AND date >= date('now') ORDER BY date, time
    `).all();
  }
  res.json(slots);
});

// Get all appointments (staff sees all, client sees own)
router.get('/', authenticate, (req, res) => {
  let appointments;
  if (req.user.role === 'client') {
    appointments = db.prepare(`
      SELECT a.*, t.title as task_title, t.service_type, u.name as client_name
      FROM appointments a
      JOIN tasks t ON a.task_id = t.id
      JOIN users u ON a.client_id = u.id
      WHERE a.client_id = ?
      ORDER BY a.scheduled_at DESC
    `).all(req.user.id);
  } else {
    appointments = db.prepare(`
      SELECT a.*, t.title as task_title, t.service_type, u.name as client_name, u.phone as client_phone
      FROM appointments a
      JOIN tasks t ON a.task_id = t.id
      JOIN users u ON a.client_id = u.id
      ORDER BY a.scheduled_at DESC
    `).all();
  }
  res.json(appointments);
});

// Book appointment (client)
router.post('/', authenticate, requireRole('client'), (req, res) => {
  const { task_id, slot_id, notes } = req.body;
  if (!task_id || !slot_id) {
    return res.status(400).json({ error: 'task_id and slot_id are required' });
  }

  const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(task_id);
  if (!task) return res.status(404).json({ error: 'Task not found' });
  if (task.client_id !== req.user.id) return res.status(403).json({ error: 'Access denied' });

  const slot = db.prepare('SELECT * FROM available_slots WHERE id = ? AND is_booked = 0').get(slot_id);
  if (!slot) return res.status(400).json({ error: 'Slot not available' });

  const scheduledAt = `${slot.date} ${slot.time}`;
  const id = uuidv4();

  const createAppointment = db.transaction(() => {
    db.prepare(`
      INSERT INTO appointments (id, task_id, client_id, scheduled_at, notes)
      VALUES (?, ?, ?, ?, ?)
    `).run(id, task_id, req.user.id, scheduledAt, notes || null);

    db.prepare('UPDATE available_slots SET is_booked = 1, appointment_id = ? WHERE id = ?')
      .run(id, slot_id);

    db.prepare("UPDATE tasks SET status = 'scheduled', updated_at = CURRENT_TIMESTAMP WHERE id = ?")
      .run(task_id);
  });

  createAppointment();

  const appointment = db.prepare('SELECT * FROM appointments WHERE id = ?').get(id);
  res.status(201).json(appointment);
});

// Update appointment status (staff)
router.patch('/:id', authenticate, requireRole('staff', 'admin'), (req, res) => {
  const { status, notes } = req.body;
  const appt = db.prepare('SELECT * FROM appointments WHERE id = ?').get(req.params.id);
  if (!appt) return res.status(404).json({ error: 'Appointment not found' });

  db.prepare('UPDATE appointments SET status = ?, notes = ? WHERE id = ?')
    .run(status ?? appt.status, notes ?? appt.notes, req.params.id);

  if (status === 'cancelled') {
    db.prepare('UPDATE available_slots SET is_booked = 0, appointment_id = NULL WHERE appointment_id = ?')
      .run(req.params.id);
  }

  const updated = db.prepare('SELECT * FROM appointments WHERE id = ?').get(req.params.id);
  res.json(updated);
});

module.exports = router;
