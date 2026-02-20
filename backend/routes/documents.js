const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const db = require('../database');
const { authenticate } = require('../middleware/auth');

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, path.join(__dirname, '../uploads')),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `${uuidv4()}${ext}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 20 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = ['.pdf', '.doc', '.docx', '.jpg', '.jpeg', '.png', '.xls', '.xlsx'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowed.includes(ext)) cb(null, true);
    else cb(new Error('File type not allowed'));
  }
});

// Get documents for a task
router.get('/task/:taskId', authenticate, (req, res) => {
  const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(req.params.taskId);
  if (!task) return res.status(404).json({ error: 'Task not found' });
  if (req.user.role === 'client' && task.client_id !== req.user.id) {
    return res.status(403).json({ error: 'Access denied' });
  }

  const docs = db.prepare(`
    SELECT d.*, u.name as uploader_name, u.role as uploader_role
    FROM documents d
    JOIN users u ON d.uploaded_by = u.id
    WHERE d.task_id = ?
    ORDER BY d.created_at DESC
  `).all(req.params.taskId);
  res.json(docs);
});

// Upload document
router.post('/task/:taskId', authenticate, upload.single('file'), (req, res) => {
  const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(req.params.taskId);
  if (!task) return res.status(404).json({ error: 'Task not found' });
  if (req.user.role === 'client' && task.client_id !== req.user.id) {
    return res.status(403).json({ error: 'Access denied' });
  }
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

  const docType = req.user.role === 'client' ? 'client_upload' :
    (req.body.doc_type || 'staff_document');

  const id = uuidv4();
  db.prepare(`
    INSERT INTO documents (id, task_id, uploaded_by, filename, original_name, mime_type, size, doc_type, description)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id, req.params.taskId, req.user.id,
    req.file.filename, req.file.originalname,
    req.file.mimetype, req.file.size,
    docType, req.body.description || null
  );

  const doc = db.prepare('SELECT * FROM documents WHERE id = ?').get(id);
  res.status(201).json(doc);
});

// Download document
router.get('/:id/download', authenticate, (req, res) => {
  const doc = db.prepare('SELECT * FROM documents WHERE id = ?').get(req.params.id);
  if (!doc) return res.status(404).json({ error: 'Document not found' });

  const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(doc.task_id);
  if (req.user.role === 'client' && task.client_id !== req.user.id) {
    return res.status(403).json({ error: 'Access denied' });
  }

  const filePath = path.join(__dirname, '../uploads', doc.filename);
  res.download(filePath, doc.original_name);
});

// Delete document
router.delete('/:id', authenticate, (req, res) => {
  const doc = db.prepare('SELECT * FROM documents WHERE id = ?').get(req.params.id);
  if (!doc) return res.status(404).json({ error: 'Document not found' });

  if (req.user.role === 'client' && doc.uploaded_by !== req.user.id) {
    return res.status(403).json({ error: 'Access denied' });
  }

  db.prepare('DELETE FROM documents WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

module.exports = router;
