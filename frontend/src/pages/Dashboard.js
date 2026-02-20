import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { tasksAPI, appointmentsAPI } from '../services/api';
import StatusBadge from '../components/StatusBadge';

export default function Dashboard() {
  const { user } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([tasksAPI.getAll(), appointmentsAPI.getAll()])
      .then(([t, a]) => {
        setTasks(t.data);
        setAppointments(a.data);
      })
      .finally(() => setLoading(false));
  }, []);

  const isClient = user?.role === 'client';

  const stats = isClient
    ? [
        { label: 'Всього завдань', value: tasks.length, color: 'bg-blue-50 text-blue-700', icon: '📋' },
        { label: 'Активних', value: tasks.filter(t => !['completed','cancelled'].includes(t.status)).length, color: 'bg-yellow-50 text-yellow-700', icon: '⚡' },
        { label: 'Завершених', value: tasks.filter(t => t.status === 'completed').length, color: 'bg-green-50 text-green-700', icon: '✅' },
        { label: 'Записів', value: appointments.length, color: 'bg-purple-50 text-purple-700', icon: '📅' },
      ]
    : [
        { label: 'Всього завдань', value: tasks.length, color: 'bg-blue-50 text-blue-700', icon: '📋' },
        { label: 'Нових', value: tasks.filter(t => t.status === 'new').length, color: 'bg-orange-50 text-orange-700', icon: '🆕' },
        { label: 'В роботі', value: tasks.filter(t => t.status === 'in_progress').length, color: 'bg-indigo-50 text-indigo-700', icon: '⚡' },
        { label: 'Завершених', value: tasks.filter(t => t.status === 'completed').length, color: 'bg-green-50 text-green-700', icon: '✅' },
      ];

  const recentTasks = tasks.slice(0, 5);
  const upcomingAppts = appointments
    .filter(a => new Date(a.scheduled_at) >= new Date() && a.status !== 'cancelled')
    .slice(0, 3);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-400 text-lg">Завантаження...</div>
      </div>
    );
  }

  return (
    <div>
      {/* Welcome */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">
          Вітаємо, {user?.name}! 👋
        </h1>
        <p className="text-gray-500 mt-1">
          {isClient
            ? 'Ваш особистий кабінет для роботи з нотаріальною конторою'
            : 'Панель управління нотаріальної контори'}
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {stats.map((s) => (
          <div key={s.label} className={`${s.color} rounded-xl p-4`}>
            <div className="text-2xl mb-1">{s.icon}</div>
            <div className="text-2xl font-bold">{s.value}</div>
            <div className="text-sm font-medium">{s.label}</div>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Recent tasks */}
        <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-gray-100">
          <div className="flex items-center justify-between px-6 py-4 border-b">
            <h2 className="font-semibold text-gray-900">
              {isClient ? 'Останні завдання' : 'Останні звернення'}
            </h2>
            <Link to="/tasks" className="text-sm text-blue-600 hover:text-blue-800 font-medium">
              Всі →
            </Link>
          </div>
          <div className="divide-y">
            {recentTasks.length === 0 ? (
              <div className="px-6 py-8 text-center text-gray-400">
                {isClient ? (
                  <>
                    <div className="text-3xl mb-2">📝</div>
                    <p>У вас поки немає завдань</p>
                    <Link
                      to="/tasks/new"
                      className="inline-block mt-3 bg-blue-900 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-800"
                    >
                      Створити завдання
                    </Link>
                  </>
                ) : (
                  <p>Немає завдань</p>
                )}
              </div>
            ) : (
              recentTasks.map((task) => (
                <Link
                  key={task.id}
                  to={`/tasks/${task.id}`}
                  className="flex items-center justify-between px-6 py-4 hover:bg-gray-50 transition-colors"
                >
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-gray-900 truncate">{task.title}</div>
                    <div className="text-xs text-gray-500 mt-0.5">
                      {task.service_type}
                      {!isClient && ` · ${task.client_name}`}
                    </div>
                  </div>
                  <StatusBadge status={task.status} />
                </Link>
              ))
            )}
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          {/* Quick action */}
          {isClient && (
            <div className="bg-blue-900 text-white rounded-xl p-5">
              <div className="text-2xl mb-2">📋</div>
              <h3 className="font-semibold mb-1">Нове звернення</h3>
              <p className="text-blue-300 text-sm mb-3">
                Створіть завдання для нотаріуса
              </p>
              <Link
                to="/tasks/new"
                className="block bg-white text-blue-900 text-center font-semibold py-2 rounded-lg text-sm hover:bg-blue-50 transition-colors"
              >
                Створити
              </Link>
            </div>
          )}

          {/* Upcoming appointments */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-100">
            <div className="flex items-center justify-between px-4 py-3 border-b">
              <h2 className="font-semibold text-gray-900 text-sm">Найближчі записи</h2>
              <Link to="/appointments" className="text-xs text-blue-600 hover:text-blue-800">
                Всі →
              </Link>
            </div>
            <div className="divide-y">
              {upcomingAppts.length === 0 ? (
                <div className="px-4 py-6 text-center text-gray-400 text-sm">
                  <div className="text-2xl mb-1">📅</div>
                  Немає запланованих записів
                </div>
              ) : (
                upcomingAppts.map((a) => (
                  <div key={a.id} className="px-4 py-3">
                    <div className="text-sm font-medium text-gray-900">{a.task_title}</div>
                    <div className="text-xs text-gray-500 mt-0.5">
                      {new Date(a.scheduled_at).toLocaleString('uk-UA', {
                        day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit'
                      })}
                    </div>
                    {!isClient && (
                      <div className="text-xs text-blue-600 mt-0.5">{a.client_name}</div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Services info */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
            <h3 className="font-semibold text-gray-900 text-sm mb-3">Послуги</h3>
            <div className="space-y-2 text-xs text-gray-600">
              {['Посвідчення договорів', 'Спадщина та заповіти', 'Довіреності', 'Засвідчення копій', 'Корпоративні документи'].map(s => (
                <div key={s} className="flex items-center space-x-2">
                  <span className="text-green-500">✓</span>
                  <span>{s}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
