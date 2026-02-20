import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { appointmentsAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';

export default function Appointments() {
  const { user } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const isClient = user?.role === 'client';

  useEffect(() => {
    appointmentsAPI.getAll()
      .then(r => setAppointments(r.data))
      .finally(() => setLoading(false));
  }, []);

  async function handleUpdateStatus(id, status) {
    await appointmentsAPI.update(id, { status });
    const r = await appointmentsAPI.getAll();
    setAppointments(r.data);
  }

  const upcoming = appointments.filter(a => new Date(a.scheduled_at) >= new Date() && a.status !== 'cancelled');
  const past = appointments.filter(a => new Date(a.scheduled_at) < new Date() || a.status === 'cancelled');

  if (loading) return <div className="flex items-center justify-center h-64 text-gray-400">Завантаження...</div>;

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">
          {isClient ? 'Мої записи' : 'Розклад прийому'}
        </h1>
        <p className="text-gray-500 text-sm mt-1">
          {isClient ? 'Ваші записи до нотаріуса' : 'Всі записи клієнтів'}
        </p>
      </div>

      {/* Upcoming */}
      <div className="mb-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-3">Майбутні записи</h2>
        {upcoming.length === 0 ? (
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-10 text-center text-gray-400">
            <div className="text-3xl mb-2">📅</div>
            <p>Немає запланованих записів</p>
            {isClient && (
              <p className="text-sm mt-1">
                Запишіться через{' '}
                <Link to="/tasks" className="text-blue-600 hover:underline">
                  своє завдання
                </Link>
              </p>
            )}
          </div>
        ) : (
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 divide-y">
            {upcoming.map(a => (
              <div key={a.id} className="px-5 py-4">
                <div className="flex items-start justify-between flex-wrap gap-2">
                  <div>
                    <div className="font-medium text-gray-900">{a.task_title}</div>
                    <div className="text-sm text-gray-500 mt-0.5">{a.service_type}</div>
                    {!isClient && (
                      <div className="text-sm text-blue-600 mt-0.5">
                        👤 {a.client_name} {a.client_phone && `· ${a.client_phone}`}
                      </div>
                    )}
                    <div className="text-sm font-medium text-gray-800 mt-1">
                      📅 {new Date(a.scheduled_at).toLocaleString('uk-UA', {
                        weekday: 'long', day: '2-digit', month: 'long',
                        year: 'numeric', hour: '2-digit', minute: '2-digit'
                      })}
                    </div>
                    {a.notes && <div className="text-xs text-gray-400 mt-1">{a.notes}</div>}
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={a.status} />
                    {!isClient && a.status === 'pending' && (
                      <>
                        <button
                          onClick={() => handleUpdateStatus(a.id, 'confirmed')}
                          className="text-xs bg-green-100 text-green-700 hover:bg-green-200 px-2 py-1 rounded"
                        >
                          Підтвердити
                        </button>
                        <button
                          onClick={() => handleUpdateStatus(a.id, 'cancelled')}
                          className="text-xs bg-red-100 text-red-700 hover:bg-red-200 px-2 py-1 rounded"
                        >
                          Скасувати
                        </button>
                      </>
                    )}
                    {!isClient && a.status === 'confirmed' && (
                      <button
                        onClick={() => handleUpdateStatus(a.id, 'completed')}
                        className="text-xs bg-blue-100 text-blue-700 hover:bg-blue-200 px-2 py-1 rounded"
                      >
                        Завершити
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Past */}
      {past.length > 0 && (
        <div>
          <h2 className="text-lg font-semibold text-gray-900 mb-3">Минулі записи</h2>
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 divide-y">
            {past.map(a => (
              <div key={a.id} className="px-5 py-3 opacity-60">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div>
                    <div className="text-sm font-medium text-gray-900">{a.task_title}</div>
                    {!isClient && <div className="text-xs text-gray-500">{a.client_name}</div>}
                    <div className="text-xs text-gray-500">
                      {new Date(a.scheduled_at).toLocaleString('uk-UA', {
                        day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
                      })}
                    </div>
                  </div>
                  <StatusBadge status={a.status} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
