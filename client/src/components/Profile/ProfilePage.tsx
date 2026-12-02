import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Activity,
  ArrowLeft,
  Briefcase,
  Calendar,
  CheckCircle2,
  Clock,
  Code2,
  Database,
  History,
  KeyRound,
  Loader2,
  Mail,
  Save,
  Trash2,
  User,
  AlertCircle,
} from 'lucide-react';
import {
  fetchUserProfile,
  updateProfile,
  changePassword,
  deleteHistoryItem,
  clearHistory,
  UserProfileResponse,
} from '../../api';
import { useAuthStore } from '../../store/authStore';

const formatDate = (iso?: string) => {
  if (!iso) return '—';
  const d = new Date(iso);
  return d.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};

const formatDateTime = (iso?: string) => {
  if (!iso) return '—';
  const d = new Date(iso);
  return d.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const getInitials = (name: string) => {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

export const ProfilePage: React.FC = () => {
  const { setSession } = useAuthStore();
  const [profile, setProfile] = useState<UserProfileResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  // Profile edit form state
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('');
  const [bio, setBio] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileFeedback, setProfileFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Password form state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordFeedback, setPasswordFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadProfile = async () => {
    setLoading(true);
    setLoadError('');
    try {
      const data = await fetchUserProfile();
      setProfile(data);
      setName(data.user.name || '');
      setEmail(data.user.email || '');
      setRole(data.user.role || 'Data Explorer');
      setBio(data.user.bio || '');
    } catch (err: any) {
      setLoadError(err?.response?.data?.error || 'Failed to load profile data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProfile();
  }, []);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileFeedback(null);
    setSavingProfile(true);
    try {
      const { user, token } = await updateProfile({ name, email, role, bio });
      setSession(user, token);
      setProfile((prev) => (prev ? { ...prev, user } : prev));
      setProfileFeedback({ type: 'success', text: 'Profile updated successfully.' });
    } catch (err: any) {
      setProfileFeedback({
        type: 'error',
        text: err?.response?.data?.error || 'Could not update profile.',
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordFeedback(null);

    if (newPassword.length < 6) {
      setPasswordFeedback({ type: 'error', text: 'New password must be at least 6 characters.' });
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setPasswordFeedback({ type: 'error', text: 'New passwords do not match.' });
      return;
    }

    setSavingPassword(true);
    try {
      const res = await changePassword({ currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      setPasswordFeedback({ type: 'success', text: res.message || 'Password changed successfully.' });
    } catch (err: any) {
      setPasswordFeedback({
        type: 'error',
        text: err?.response?.data?.error || 'Could not update password.',
      });
    } finally {
      setSavingPassword(false);
    }
  };

  const handleDeleteHistoryItem = async (id: number) => {
    try {
      await deleteHistoryItem(id);
      setProfile((prev) => {
        if (!prev) return prev;
        const removed = prev.recentQueries.find((q) => q.id === id);
        return {
          ...prev,
          stats: {
            ...prev.stats,
            totalQueries: Math.max(0, prev.stats.totalQueries - 1),
            totalRowsAnalyzed: Math.max(0, prev.stats.totalRowsAnalyzed - (removed?.row_count || 0)),
          },
          recentQueries: prev.recentQueries.filter((q) => q.id !== id),
        };
      });
    } catch (err) {
      console.error('Failed to delete history item:', err);
    }
  };

  const handleClearHistory = async () => {
    try {
      await clearHistory();
      setProfile((prev) =>
        prev
          ? {
              ...prev,
              stats: { totalQueries: 0, queriesLast7Days: 0, totalRowsAnalyzed: 0 },
              recentQueries: [],
            }
          : prev
      );
    } catch (err) {
      console.error('Failed to clear history:', err);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center text-gray-500 gap-2">
        <Loader2 className="animate-spin text-indigo-600" size={24} />
        <span>Loading your profile...</span>
      </div>
    );
  }

  if (loadError || !profile) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12">
        <div className="bg-white rounded-2xl border border-red-200 p-6 text-center">
          <AlertCircle className="mx-auto text-red-500 mb-2" size={32} />
          <p className="text-red-700 font-medium">{loadError || 'Profile unavailable.'}</p>
          <button
            onClick={loadProfile}
            className="mt-4 px-4 py-2 bg-indigo-600 text-white rounded-xl text-sm font-medium hover:bg-indigo-700 cursor-pointer"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  const { user, stats, recentQueries } = profile;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex items-center justify-between">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-600 hover:text-indigo-600 transition-colors"
        >
          <ArrowLeft size={16} />
          <span>Back to Query Chat</span>
        </Link>
      </div>

      {/* User Overview Card */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white rounded-3xl border border-gray-200/80 shadow-sm overflow-hidden"
      >
        <div className="h-24 bg-gradient-to-r from-indigo-600 via-indigo-500 to-purple-500" />
        <div className="px-6 sm:px-8 pb-6 -mt-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="flex items-end gap-4">
            <div className="w-20 h-20 rounded-2xl bg-white p-1.5 shadow-md">
              <div className="w-full h-full rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center text-2xl font-bold">
                {getInitials(user.name)}
              </div>
            </div>
            <div className="pb-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-bold text-gray-900">{user.name}</h1>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-indigo-50 text-indigo-700 border border-indigo-100">
                  {user.role || 'Data Explorer'}
                </span>
              </div>
              {user.email && (
                <p className="text-sm text-gray-500 mt-0.5 flex items-center gap-1.5">
                  <Mail size={14} />
                  <span>{user.email}</span>
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-4 text-xs text-gray-500 pb-1">
            <div className="flex items-center gap-1.5">
              <Calendar size={14} className="text-gray-400" />
              <span>Joined {formatDate(user.created_at)}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Clock size={14} className="text-gray-400" />
              <span>Last login {formatDateTime(user.last_login_at)}</span>
            </div>
          </div>
        </div>
        {user.bio && (
          <div className="px-6 sm:px-8 pb-6 pt-1 text-sm text-gray-600 border-t border-gray-100 mt-2">
            <p className="pt-3">{user.bio}</p>
          </div>
        )}
      </motion.div>

      {/* Activity Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-gray-200/80 p-5 shadow-sm flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <Database size={20} />
          </div>
          <div>
            <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">Total Queries</p>
            <p className="text-2xl font-bold text-gray-900">{stats.totalQueries}</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-200/80 p-5 shadow-sm flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <Activity size={20} />
          </div>
          <div>
            <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">Last 7 Days</p>
            <p className="text-2xl font-bold text-gray-900">{stats.queriesLast7Days}</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-200/80 p-5 shadow-sm flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <History size={20} />
          </div>
          <div>
            <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">Rows Analyzed</p>
            <p className="text-2xl font-bold text-gray-900">{stats.totalRowsAnalyzed.toLocaleString()}</p>
          </div>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Account Info & Security */}
        <div className="lg:col-span-5 space-y-6">
          <form
            onSubmit={handleSaveProfile}
            className="bg-white rounded-2xl border border-gray-200/80 p-6 shadow-sm space-y-4"
          >
            <div className="flex items-center gap-2 text-gray-900 font-semibold">
              <User size={18} className="text-indigo-600" />
              <h2>Account Details</h2>
            </div>

            {profileFeedback && (
              <div
                className={`flex items-center gap-2 p-3 rounded-xl text-sm border ${
                  profileFeedback.type === 'success'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                    : 'bg-red-50 border-red-200 text-red-700'
                }`}
              >
                {profileFeedback.type === 'success' ? (
                  <CheckCircle2 size={16} className="shrink-0" />
                ) : (
                  <AlertCircle size={16} className="shrink-0" />
                )}
                <span>{profileFeedback.text}</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="w-full px-3.5 py-2 rounded-xl border border-gray-200 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Role / Title</label>
              <div className="relative">
                <Briefcase size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  placeholder="e.g., Data Analyst"
                  className="w-full pl-9 pr-3.5 py-2 rounded-xl border border-gray-200 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-3.5 py-2 rounded-xl border border-gray-200 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Bio</label>
              <textarea
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Tell us a little about what data you work with..."
                className="w-full px-3.5 py-2 rounded-xl border border-gray-200 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 resize-none"
              />
            </div>

            <button
              type="submit"
              disabled={savingProfile}
              className="w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-60 cursor-pointer"
            >
              {savingProfile ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
              <span>{savingProfile ? 'Saving...' : 'Save Profile'}</span>
            </button>
          </form>

          <form
            onSubmit={handleChangePassword}
            className="bg-white rounded-2xl border border-gray-200/80 p-6 shadow-sm space-y-4"
          >
            <div className="flex items-center gap-2 text-gray-900 font-semibold">
              <KeyRound size={18} className="text-indigo-600" />
              <h2>Change Password</h2>
            </div>

            {passwordFeedback && (
              <div
                className={`flex items-center gap-2 p-3 rounded-xl text-sm border ${
                  passwordFeedback.type === 'success'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                    : 'bg-red-50 border-red-200 text-red-700'
                }`}
              >
                {passwordFeedback.type === 'success' ? (
                  <CheckCircle2 size={16} className="shrink-0" />
                ) : (
                  <AlertCircle size={16} className="shrink-0" />
                )}
                <span>{passwordFeedback.text}</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Current Password</label>
              <input
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                required
                className="w-full px-3.5 py-2 rounded-xl border border-gray-200 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">New Password</label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Min. 6 characters"
                required
                className="w-full px-3.5 py-2 rounded-xl border border-gray-200 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Confirm New Password</label>
              <input
                type="password"
                value={confirmNewPassword}
                onChange={(e) => setConfirmNewPassword(e.target.value)}
                required
                className="w-full px-3.5 py-2 rounded-xl border border-gray-200 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
              />
            </div>

            <button
              type="submit"
              disabled={savingPassword}
              className="w-full py-2.5 px-4 rounded-xl bg-gray-900 hover:bg-gray-800 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-60 cursor-pointer"
            >
              {savingPassword ? <Loader2 size={16} className="animate-spin" /> : <KeyRound size={16} />}
              <span>{savingPassword ? 'Updating...' : 'Update Password'}</span>
            </button>
          </form>
        </div>

        {/* Right: User's Saved Query History */}
        <div className="lg:col-span-7">
          <div className="bg-white rounded-2xl border border-gray-200/80 p-6 shadow-sm">
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-2 text-gray-900 font-semibold">
                <History size={18} className="text-indigo-600" />
                <h2>Your Query History</h2>
              </div>
              {recentQueries.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearHistory}
                  className="text-xs font-medium text-red-600 hover:text-red-700 hover:bg-red-50 px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer"
                >
                  Clear All
                </button>
              )}
            </div>

            {recentQueries.length === 0 ? (
              <div className="py-12 text-center text-gray-500">
                <Database className="mx-auto text-gray-300 mb-3" size={36} />
                <p className="font-medium text-gray-700">No queries recorded yet</p>
                <p className="text-sm mt-1">
                  Questions you ask on the main chat page will automatically appear here.
                </p>
                <Link
                  to="/"
                  className="inline-flex items-center gap-2 mt-4 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium transition-colors"
                >
                  Start Asking Questions
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                {recentQueries.map((item) => (
                  <div
                    key={item.id}
                    className="p-4 rounded-2xl border border-gray-100 bg-gray-50/70 hover:bg-gray-50 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-medium text-gray-900 text-sm">{item.question}</p>
                        <p className="text-xs text-gray-500 mt-0.5">
                          {formatDateTime(item.created_at)} · {item.row_count}{' '}
                          {item.row_count === 1 ? 'row' : 'rows'}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteHistoryItem(item.id)}
                        className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                        title="Delete entry"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>

                    {item.summary && (
                      <p className="text-xs text-gray-600 mt-2.5 leading-relaxed line-clamp-3">
                        {item.summary}
                      </p>
                    )}

                    <div className="mt-3">
                      <div className="flex items-center gap-1.5 text-[11px] font-semibold text-gray-500 uppercase tracking-wider mb-1">
                        <Code2 size={12} />
                        <span>SQL</span>
                      </div>
                      <pre className="bg-white p-2.5 rounded-xl text-xs text-gray-700 overflow-x-auto border border-gray-200/70 font-mono">
                        <code>{item.sql_query}</code>
                      </pre>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
