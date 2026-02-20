import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { tasksAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';

const SERVICE_TYPES = [
  'Посвідчення договору',
  'Спадщина / заповіт',
  'Довіреність',
  'Засвідчення копій',
  'Корпоративні документи',
  'Інше',
];

export default function TaskList() {
  const { user } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');

  useEffect(() => {
    tasksAPI.getAll().then(r => setTasks(r.data)).finally(() => setLoading(false));
  }, []);

  const isClient = user?.role === 'client';

  const statusGroups = isClient
    ? ['all', 'new', 'in_review', 'in_progress', 'estimate_sent', 'scheduled', 'completed']
    : ['all', 'new', 'in_review', 'awaiting_docs', 'in_progress', 'estimate_sent', 'estimate_approved', 'scheduled', 'completed'];

  const filtered = tasks.filter(t => {
    const matchStatus = filter === 'all' || t.status === filter;
    const matchSearch = !search || t.title.toLowerCase().includes(search.toLowerCase()) ||
      t.service_type.toLowerCase().includes(search.toLowerCase());
    return matchStatus && matchSearch;
  });

  const statusLabel = {
    all: 'Всі', new: 'Нові', in_review: 'На розгляді',
    awaiting_docs: 'Очікує документи', in_progress: 'В роботі',
    estimate_sent: 'Кошторис', estimate_approved: 'Схвалено',
    scheduled: 'Заплановано', completed: 'Завершено',
  };

  if (loading) return <div className="flex items-center justify-center h-64 text-gray-400">Завантаження...</div>;

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            {isClient ? 'Мої завдання' : 'Всі звернення'}
          </h1>
          <p className="text-gray-500 text-sm mt-1">{tasks.length} завдань загалом</p>
        </div>
        {isClient && (
          <Link
            to="/tasks/new"
            className="inline-flex items-center bg-blue-900 hover:bg-blue-800 text-white font-semibold px-4 py-2 rounded-lg text-sm transition-colors"
          >
            + Нове завдання
          </Link>
        )}
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 mb-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            placeholder="Пошук..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 flex-1"
          />
          <div className="flex flex-wrap gap-1">
            {statusGroups.map(s => (
              <button
                key={s}
                onClick={() => setFilter(s)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  filter === s
                    ? 'bg-blue-900 text-white'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                {statusLabel[s]}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Task list */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-12 text-center">
          <div className="text-4xl mb-3">📋</div>
          <h3 className="text-gray-700 font-medium mb-1">Завдань не знайдено</h3>
          <p className="text-gray-400 text-sm">
            {isClient ? 'Створіть своє перше завдання для нотаріуса' : 'Немає завдань за обраним фільтром'}
          </p>
          {isClient && (
            <Link to="/tasks/new" className="inline-block mt-4 bg-blue-900 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-800">
              Створити завдання
            </Link>
          )}
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 divide-y">
          {filtered.map(task => (
            <Link
              key={task.id}
              to={`/tasks/${task.id}`}
              className="flex items-center justify-between px-6 py-4 hover:bg-gray-50 transition-colors"
            >
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-sm font-semibold text-gray-900 truncate">{task.title}</span>
                  {task.priority === 'high' && (
                    <span className="text-xs bg-red-100 text-red-600 px-1.5 py-0.5 rounded">Терміново</span>
                  )}
                </div>
                <div className="text-xs text-gray-500 flex items-center gap-3 flex-wrap">
                  <span>📁 {task.service_type}</span>
                  {!isClient && <span>👤 {task.client_name}</span>}
                  <span>🕐 {new Date(task.created_at).toLocaleDateString('uk-UA')}</span>
                  {task.staff_name && <span>👨‍💼 {task.staff_name}</span>}
                </div>
              </div>
              <div className="ml-4 flex-shrink-0">
                <StatusBadge status={task.status} />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
