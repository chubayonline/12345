# Нотаріальний клієнтський портал

Веб-застосунок для взаємодії клієнтів з нотаріальною конторою.

## Можливості

### Для клієнтів:
- 🔐 Особистий кабінет (реєстрація / вхід)
- 📋 Створення звернень до нотаріуса (вибір типу послуги)
- 📁 Завантаження документів
- 💰 Перегляд та погодження кошторису
- 📅 Запис на прийом (вибір зручного часу)
- 💬 Переписка з юристом по кожному завданню

### Для юристів / персоналу:
- 📊 Панель управління зі статистикою
- 📋 Перегляд всіх звернень з фільтрацією
- 👤 Призначення відповідального юриста
- 💰 Формування та надсилання кошторисів
- 📅 Управління розкладом прийому
- 💬 Переписка з клієнтами

## Стек технологій

- **Backend**: Node.js + Express.js + SQLite (better-sqlite3) + JWT
- **Frontend**: React + Tailwind CSS (CDN)
- **Авторизація**: JWT токени
- **Завантаження файлів**: Multer

## Запуск

### Встановлення залежностей

\`\`\`bash
# Backend
cd backend && npm install

# Frontend
cd frontend && npm install
\`\`\`

### Розробка

\`\`\`bash
# Terminal 1 — Backend (порт 5000)
cd backend && npm run dev

# Terminal 2 — Frontend (порт 3000)
cd frontend && npm start
\`\`\`

### Продакшн

\`\`\`bash
cd frontend && npm run build
cd ../backend && npm start
# Відкрити: http://localhost:5000
\`\`\`

## Демо-доступ

| Роль | Email | Пароль |
|------|-------|--------|
| Клієнт | client@demo.ua | demo123 |
| Юрист | staff@demo.ua | demo123 |

## Структура проекту

\`\`\`
notary-portal/
├── backend/
│   ├── server.js          # Express сервер + seeding
│   ├── database.js        # SQLite схема
│   ├── middleware/
│   │   └── auth.js        # JWT middleware
│   ├── routes/
│   │   ├── auth.js        # Авторизація
│   │   ├── tasks.js       # Завдання + повідомлення
│   │   ├── documents.js   # Документи
│   │   ├── estimates.js   # Кошториси
│   │   └── appointments.js # Записи
│   └── uploads/           # Завантажені файли
└── frontend/
    └── src/
        ├── App.js
        ├── context/AuthContext.js
        ├── services/api.js
        ├── components/
        │   ├── Layout.js
        │   └── StatusBadge.js
        └── pages/
            ├── Login.js
            ├── Dashboard.js
            ├── TaskList.js
            ├── TaskDetail.js  # Документи, кошторис, запис, чат
            ├── NewTask.js
            └── Appointments.js
\`\`\`

## Статуси завдань

| Статус | Опис |
|--------|------|
| `new` | Нове звернення |
| `in_review` | На розгляді юристом |
| `awaiting_docs` | Очікує документи від клієнта |
| `in_progress` | В роботі |
| `estimate_sent` | Кошторис надіслано клієнту |
| `estimate_approved` | Кошторис погоджено |
| `scheduled` | Запис на прийом оформлено |
| `completed` | Завершено |
| `cancelled` | Скасовано |
