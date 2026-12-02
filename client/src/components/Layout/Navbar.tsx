import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Database, LogOut, MessageSquare, User } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';

const getInitials = (name: string) => {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

export const Navbar: React.FC = () => {
  const { user, logout } = useAuthStore();
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  const isChat = location.pathname === '/';
  const isProfile = location.pathname === '/profile';

  return (
    <header className="sticky top-0 z-30 h-16 bg-white/90 backdrop-blur-md border-b border-gray-200/80">
      <div className="max-w-5xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2.5 group">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-600 to-indigo-500 flex items-center justify-center text-white shadow-sm group-hover:shadow transition-shadow">
            <Database size={18} />
          </div>
          <div className="flex flex-col">
            <span className="font-bold text-gray-900 leading-tight text-sm sm:text-base">
              Data Speaks 2.0
            </span>
            <span className="text-[11px] text-gray-500 hidden sm:block">
              Voice-to-SQL Analytics
            </span>
          </div>
        </Link>

        <nav className="flex items-center gap-2 sm:gap-3">
          <Link
            to="/"
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium transition-colors ${
              isChat
                ? 'bg-indigo-50 text-indigo-700'
                : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
            }`}
          >
            <MessageSquare size={16} />
            <span className="hidden sm:inline">Chat</span>
          </Link>

          <Link
            to="/profile"
            className={`flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-xl text-sm font-medium border transition-colors ${
              isProfile
                ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50 hover:border-gray-300'
            }`}
            title="View your profile"
          >
            <span
              className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${
                isProfile
                  ? 'bg-white/20 text-white'
                  : 'bg-indigo-100 text-indigo-700'
              }`}
            >
              {user?.name ? getInitials(user.name) : <User size={14} />}
            </span>
            <span className="max-w-[120px] truncate">{user?.name || 'Profile'}</span>
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium text-gray-600 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
            title="Log out"
          >
            <LogOut size={16} />
            <span className="hidden md:inline">Logout</span>
          </button>
        </nav>
      </div>
    </header>
  );
};
