import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { tasksAPI } from '../services/api';

const SERVICE_TYPES = [
  { value: 'Посвідчення договору', icon: '📜', desc: 'Купівля-продаж, дарування, оренда' },
  { value: 'Спадщина / заповіт', icon: '🏛️', desc: 'Оформлення спадщини, складання заповіту' },
  { value: 'Довіреність', icon: '✍️', desc: 'Генеральна, спеціальна довіреність' },
  { value: 'Засвідчення копій', icon: '📄', desc: 'Копії документів, переклади' },
  { value: 'Корпоративні документи', icon: '🏢', desc: 'Статути, рішення, протоколи' },
  { value: 'Інше', icon: '📋', desc: 'Інші нотаріальні дії' },
];

export default function NewTask() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ title: '', service_type: '', description: '', priority: 'normal' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.service_type) { setError('Оберіть тип послуги'); return; }
    setLoading(true);
    try {
      const res = await tasksAPI.create(form);
      navigate(`/tasks/${res.data.id}`);
    } catch (err) {
      setError(err.response?.data?.error || 'Помилка при створенні');
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-6">
        <button onClick={() => navigate(-1)} className="text-blue-600 hover:text-blue-800 text-sm mb-3">
          ← Назад
        </button>
        <h1 className="text-2xl font-bold text-gray-900">Нове звернення до нотаріуса</h1>
        <p className="text-gray-500 text-sm mt-1">Заповніть форму, і наш юрист зв'яжеться з вами</p>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg px-4 py-3 mb-4 text-sm">{error}</div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Service type */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
          <h2 className="font-semibold text-gray-900 mb-4">1. Тип послуги *</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {SERVICE_TYPES.map(s => (
              <button
                key={s.value}
                type="button"
                onClick={() => setForm({ ...form, service_type: s.value })}
                className={`p-3 rounded-lg border-2 text-left transition-all ${
                  form.service_type === s.value
                    ? 'border-blue-600 bg-blue-50'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <div className="text-2xl mb-1">{s.icon}</div>
                <div className="text-xs font-semibold text-gray-900">{s.value}</div>
                <div className="text-xs text-gray-400 mt-0.5">{s.desc}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Details */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5 space-y-4">
          <h2 className="font-semibold text-gray-900">2. Деталі звернення</h2>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Назва / тема *
            </label>
            <input
              type="text"
              required
              value={form.title}
              onChange={e => setForm({ ...form, title: e.target.value })}
              placeholder="напр. Посвідчення договору купівлі-продажу квартири"
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Опис ситуації
            </label>
            <textarea
              value={form.description}
              onChange={e => setForm({ ...form, description: e.target.value })}
              rows={5}
              placeholder="Опишіть детально вашу ситуацію, що саме потрібно зробити, які є особливості..."
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Пріоритет</label>
            <div className="flex gap-3">
              {[
                { value: 'low', label: 'Не терміново', color: 'border-gray-200' },
                { value: 'normal', label: 'Звичайний', color: 'border-gray-200' },
                { value: 'high', label: '🔴 Терміново', color: 'border-red-200' },
              ].map(p => (
                <label key={p.value} className="flex-1 cursor-pointer">
                  <input
                    type="radio"
                    name="priority"
                    value={p.value}
                    checked={form.priority === p.value}
                    onChange={e => setForm({ ...form, priority: e.target.value })}
                    className="sr-only"
                  />
                  <div className={`p-3 rounded-lg border-2 text-center text-sm font-medium transition-all ${
                    form.priority === p.value ? 'border-blue-600 bg-blue-50 text-blue-900' : `${p.color} text-gray-600`
                  }`}>
                    {p.label}
                  </div>
                </label>
              ))}
            </div>
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-blue-900 hover:bg-blue-800 disabled:bg-blue-400 text-white font-semibold py-3 rounded-lg transition-colors"
        >
          {loading ? 'Відправка...' : 'Надіслати звернення →'}
        </button>
      </form>
    </div>
  );
}
