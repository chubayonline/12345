import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const clientNav = [
  { to: '/dashboard', label: 'Мій кабінет', icon: '🏠' },
  { to: '/tasks', label: 'Мої завдання', icon: '📋' },
  { to: '/appointments', label: 'Запис', icon: '📅' },
];

const staffNav = [
  { to: '/dashboard', label: 'Огляд', icon: '📊' },
  { to: '/tasks', label: 'Всі завдання', icon: '📋' },
  { to: '/appointments', label: 'Розклад', icon: '📅' },
];

export default function Layout({ children }) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const nav = user?.role === 'client' ? clientNav : staffNav;

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Header */}
      <header className="bg-blue-900 text-white shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-3">
              <span className="text-2xl">⚖️</span>
              <div>
                <div className="font-bold text-lg leading-tight">Нотаріальна контора</div>
                <div className="text-blue-300 text-xs">Клієнтський портал</div>
              </div>
            </div>

            {/* Desktop nav */}
            <nav className="hidden md:flex items-center space-x-1">
              {nav.map(({ to, label, icon }) => (
                <Link
                  key={to}
                  to={to}
                  className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                    location.pathname.startsWith(to)
                      ? 'bg-blue-700 text-white'
                      : 'text-blue-200 hover:bg-blue-800 hover:text-white'
                  }`}
                >
                  {icon} {label}
                </Link>
              ))}
            </nav>

            <div className="flex items-center space-x-3">
              <div className="hidden md:block text-right">
                <div className="text-sm font-medium">{user?.name}</div>
                <div className="text-blue-300 text-xs">
                  {user?.role === 'client' ? 'Клієнт' : 'Юрист'}
                </div>
              </div>
              <button
                onClick={handleLogout}
                className="bg-blue-800 hover:bg-blue-700 px-3 py-1.5 rounded-md text-sm transition-colors"
              >
                Вийти
              </button>
              <button
                className="md:hidden text-white"
                onClick={() => setMenuOpen(!menuOpen)}
              >
                ☰
              </button>
            </div>
          </div>
        </div>

        {/* Mobile nav */}
        {menuOpen && (
          <div className="md:hidden bg-blue-800 px-4 pb-3">
            {nav.map(({ to, label, icon }) => (
              <Link
                key={to}
                to={to}
                onClick={() => setMenuOpen(false)}
                className="block py-2 text-blue-200 hover:text-white"
              >
                {icon} {label}
              </Link>
            ))}
          </div>
        )}
      </header>

      {/* Content */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8">
        {children}
      </main>

      <footer className="bg-white border-t text-center text-gray-400 text-xs py-4">
        © 2024 Нотаріальна контора — Усі права захищено
      </footer>
    </div>
  );
}
