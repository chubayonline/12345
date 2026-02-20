const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.use('/api/auth', require('./routes/auth'));
app.use('/api/tasks', require('./routes/tasks'));
app.use('/api/documents', require('./routes/documents'));
app.use('/api/estimates', require('./routes/estimates'));
app.use('/api/appointments', require('./routes/appointments'));

// Seed demo data
const db = require('./database');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');

function seedDemo() {
  const clientExists = db.prepare("SELECT id FROM users WHERE email = 'client@demo.ua'").get();
  if (clientExists) return;

  const clientId = uuidv4();
  const staffId = uuidv4();
  db.prepare('INSERT INTO users (id, email, password, name, phone, role) VALUES (?, ?, ?, ?, ?, ?)')
    .run(clientId, 'client@demo.ua', bcrypt.hashSync('demo123', 10), 'Іван Петренко', '+380501234567', 'client');
  db.prepare('INSERT INTO users (id, email, password, name, phone, role) VALUES (?, ?, ?, ?, ?, ?)')
    .run(staffId, 'staff@demo.ua', bcrypt.hashSync('demo123', 10), 'Марія Коваль', '+380671234567', 'staff');

  // Demo slots
  const today = new Date();
  const times = ['09:00', '10:00', '11:00', '12:00', '14:00', '15:00', '16:00'];
  for (let i = 1; i <= 14; i++) {
    const d = new Date(today);
    d.setDate(d.getDate() + i);
    if (d.getDay() === 0 || d.getDay() === 6) continue;
    const dateStr = d.toISOString().split('T')[0];
    for (const t of times) {
      try {
        db.prepare('INSERT OR IGNORE INTO available_slots (id, date, time) VALUES (?, ?, ?)').run(uuidv4(), dateStr, t);
      } catch {}
    }
  }

  console.log('Demo data seeded: client@demo.ua / demo123, staff@demo.ua / demo123');
}

seedDemo();

// Serve React build in production
app.use(express.static(path.join(__dirname, '../frontend/build')));
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/build/index.html'));
});

app.listen(PORT, () => console.log(`Notary Portal running on port ${PORT}`));
