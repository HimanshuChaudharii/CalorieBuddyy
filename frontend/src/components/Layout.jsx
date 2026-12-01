import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BarChart3,
  Bell,
  BookOpen,
  ChevronDown,
  Home,
  LogOut,
  Menu,
  Moon,
  Plus,
  Search,
  Settings,
  Sun,
  User,
} from 'lucide-react';
import Sidebar from './Sidebar';
import FitnessBackground3D from './FitnessBackground3D';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import api from '../api/client';

export default function Layout({ title, subtitle, children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const { theme, toggleTheme } = useTheme();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searchOpen, setSearchOpen] = useState(false);

  const remindersEnabled = user?.settings?.reminders_enabled ?? true;
  const mealTimes = user?.settings?.meal_reminder_times || {
    Breakfast: '08:30',
    Lunch: '13:00',
    'Evening Snacks': '17:30',
    Dinner: '20:00',
  };

  useEffect(() => {
    api
      .get('/api/notifications')
      .then(({ data }) => {
        setNotifications(data.notifications || []);
        setUnreadCount(data.unread_count || 0);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const q = searchQuery.trim();
    if (!q) {
      setSearchResults([]);
      return;
    }
    const timer = setTimeout(() => {
      api
        .get(`/api/food/search?q=${encodeURIComponent(q)}`)
        .then(({ data }) => {
          setSearchResults((data.items || []).slice(0, 6));
          setSearchOpen(true);
        })
        .catch(() => {});
    }, 220);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  return (
    <div className="relative flex min-h-screen">
      {/* 3D Interactive Fitness Background */}
      <FitnessBackground3D />
      <Sidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((c) => !c)}
      />

      <div className="flex min-w-0 flex-1 flex-col pb-24 lg:pb-6">
        {/* Global Frosted Top Navigation Bar */}
        <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-white/60 bg-white/75 px-4 py-3 backdrop-blur-xl dark:border-b-white/[0.06] dark:bg-[#14151A]/85 sm:px-6 lg:px-8">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="rounded-2xl border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-100 active:scale-95 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>

            {/* Global Food Search Bar */}
            <div className="relative w-full max-w-md">
              <Search className="pointer-events-none absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onFocus={() => searchResults.length > 0 && setSearchOpen(true)}
                onBlur={() => setTimeout(() => setSearchOpen(false), 180)}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search foods, recipes..."
                className="w-full rounded-full border border-slate-200/90 bg-[#F5F8FF] py-2 pl-10 pr-4 text-xs font-medium text-slate-800 outline-none transition focus:border-[#1677F8] focus:bg-white focus:ring-4 focus:ring-[#1677F8]/15 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 sm:text-sm"
              />
              {searchOpen && searchResults.length > 0 && (
                <div className="animate-pop-in absolute left-0 right-0 mt-2 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl dark:border-slate-700 dark:bg-slate-900">
                  {searchResults.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onMouseDown={() => {
                        setSearchOpen(false);
                        setSearchQuery('');
                        navigate('/diary');
                      }}
                      className="flex w-full items-center justify-between px-4 py-2.5 text-left text-xs hover:bg-[#F5F8FF] dark:hover:bg-slate-800"
                    >
                      <div>
                        <p className="font-bold text-slate-900 dark:text-white">{item.name}</p>
                        <p className="text-[11px] text-slate-400">
                          {item.serving_label || `${item.serving_grams}g`} &middot; P {item.protein_g}g &middot; C {item.carbs_g}g
                        </p>
                      </div>
                      <span className="font-extrabold text-[#1677F8]">{item.calories} kcal</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right Header Controls: Home, Theme, Notifications, Profile Dropdown */}
          <div className="flex items-center gap-2.5">
            <Link
              to="/"
              className="hidden items-center gap-1.5 rounded-full border border-slate-200/90 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 transition hover:border-blue-300 hover:text-[#1677F8] active:scale-95 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 sm:inline-flex"
              title="Go to Home / Landing Page"
            >
              <Home className="h-3.5 w-3.5" />
              Home
            </Link>
            <button
              onClick={toggleTheme}
              className="rounded-full border border-slate-200/90 bg-white p-2.5 text-slate-600 transition hover:border-blue-300 hover:text-[#1677F8] active:scale-95 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
              aria-label="Toggle theme"
              title="Toggle light/dark mode"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <div className="relative">
              <button
                onClick={() => {
                  const nextOpen = !notifOpen;
                  setNotifOpen(nextOpen);
                  setProfileMenuOpen(false);
                  if (nextOpen && unreadCount > 0) {
                    setUnreadCount(0);
                    api.post('/api/notifications/read').catch(() => {});
                  }
                }}
                className="relative rounded-full border border-slate-200/90 bg-white p-2.5 text-slate-600 transition hover:border-blue-300 hover:text-[#1677F8] active:scale-95 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
                {(unreadCount > 0 || remindersEnabled) && (
                  <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-rose-500 ring-2 ring-white dark:ring-slate-800" />
                )}
              </button>
              <AnimatePresence>
                {notifOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.96 }}
                    transition={{ duration: 0.16 }}
                    className="absolute right-0 mt-2 w-80 rounded-2xl border border-slate-100 bg-white p-4 shadow-2xl dark:border-slate-700 dark:bg-slate-900"
                  >
                    <div className="mb-2.5 flex items-center justify-between">
                      <span className="text-sm font-bold text-slate-900 dark:text-white">Smart Notifications</span>
                      <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-bold text-[#1677F8] dark:bg-blue-950/60">
                        {remindersEnabled ? 'Active' : 'Paused'}
                      </span>
                    </div>
                    {notifications.length > 0 ? (
                      <div className="space-y-2 text-xs">
                        {notifications.map((n) => (
                          <button
                            key={n.id}
                            type="button"
                            onClick={() => {
                              setNotifOpen(false);
                              if (n.action_path) navigate(n.action_path);
                            }}
                            className="block w-full rounded-xl bg-[#F5F8FF] p-2.5 text-left transition hover:bg-blue-50 dark:bg-slate-800 dark:hover:bg-slate-700/80"
                          >
                            <p className="font-bold text-slate-900 dark:text-white">{n.title}</p>
                            <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-300">{n.message}</p>
                          </button>
                        ))}
                      </div>
                    ) : (
                      <div className="space-y-1.5 text-xs">
                        {Object.entries(mealTimes).map(([meal, tm]) => (
                          <div key={meal} className="flex justify-between rounded-xl bg-[#F5F8FF] px-3 py-2 dark:bg-slate-800">
                            <span className="font-medium text-slate-600 dark:text-slate-300">{meal}</span>
                            <span className="tabular-nums font-bold text-[#1677F8]">{tm}</span>
                          </div>
                        ))}
                      </div>
                    )}
                    <Link
                      to="/settings"
                      onClick={() => setNotifOpen(false)}
                      className="mt-3 block text-center text-xs font-bold text-[#1677F8] hover:underline"
                    >
                      Manage Reminders in Settings &rarr;
                    </Link>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div className="relative">
              <button
                onClick={() => {
                  setProfileMenuOpen((p) => !p);
                  setNotifOpen(false);
                }}
                className="flex items-center gap-2 rounded-full border border-slate-200/90 bg-white py-1 pl-1.5 pr-3 transition hover:border-blue-300 dark:border-slate-700 dark:bg-slate-800"
              >
                {user?.profile_picture ? (
                  <img
                    src={user.profile_picture}
                    alt={user.name}
                    className="h-7 w-7 rounded-full object-cover"
                  />
                ) : (
                  <div className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-[#1677F8] to-purple-600 text-xs font-extrabold text-white">
                    {user?.name?.charAt(0)?.toUpperCase() || 'U'}
                  </div>
                )}
                <span className="hidden max-w-[110px] truncate text-xs font-bold text-slate-700 dark:text-slate-200 sm:inline">
                  {user?.name?.split(' ')[0] || 'User'}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
              </button>

              {profileMenuOpen && (
                <div className="animate-pop-in absolute right-0 mt-2 w-48 overflow-hidden rounded-2xl border border-slate-100 bg-white p-1.5 shadow-2xl dark:border-slate-700 dark:bg-slate-900">
                  <Link
                    to="/profile"
                    onClick={() => setProfileMenuOpen(false)}
                    className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-bold text-slate-700 hover:bg-[#F5F8FF] hover:text-[#1677F8] dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <User className="h-4 w-4" /> My Profile
                  </Link>
                  <Link
                    to="/settings"
                    onClick={() => setProfileMenuOpen(false)}
                    className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-bold text-slate-700 hover:bg-[#F5F8FF] hover:text-[#1677F8] dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <Settings className="h-4 w-4" /> Settings
                  </Link>
                  <button
                    onClick={logout}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-bold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                  >
                    <LogOut className="h-4 w-4" /> Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <motion.main
          key={location.pathname}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8"
        >
          {(title || subtitle) && (
            <div className="mb-5">
              {title && (
                <h1 className="font-display text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-[26px]">
                  {title}
                </h1>
              )}
              {subtitle && (
                <p className="mt-0.5 text-xs font-medium text-slate-500 dark:text-slate-400 sm:text-sm">
                  {subtitle}
                </p>
              )}
            </div>
          )}
          {children}
        </motion.main>
      </div>

      {/* Mobile Floating Dock */}
      <nav className="fixed bottom-4 left-1/2 z-40 flex -translate-x-1/2 items-center gap-2 rounded-full bg-slate-900/95 px-3 py-2 text-slate-400 shadow-2xl backdrop-blur-xl dark:border dark:border-slate-700/80 lg:hidden">
        <NavLink
          to="/dashboard"
          className={({ isActive }) =>
            `rounded-full p-2.5 transition active:scale-90 ${isActive ? 'bg-[#1677F8] text-white' : 'hover:text-white'}`
          }
          aria-label="Dashboard"
        >
          <BarChart3 className="h-5 w-5" />
        </NavLink>
        <NavLink
          to="/diary"
          className={({ isActive }) =>
            `rounded-full p-2.5 transition active:scale-90 ${isActive ? 'bg-[#1677F8] text-white' : 'hover:text-white'}`
          }
          aria-label="Food Diary"
        >
          <BookOpen className="h-5 w-5" />
        </NavLink>
        <NavLink
          to="/scan"
          className="flex h-11 w-11 items-center justify-center rounded-full bg-[#1677F8] text-white shadow-lg transition hover:scale-105 active:scale-90"
          aria-label="Scan Food"
        >
          <Plus className="h-6 w-6" />
        </NavLink>
        <NavLink
          to="/analytics"
          className={({ isActive }) =>
            `rounded-full p-2.5 transition active:scale-90 ${isActive ? 'bg-[#1677F8] text-white' : 'hover:text-white'}`
          }
          aria-label="Analytics"
        >
          <BarChart3 className="h-5 w-5" />
        </NavLink>
        <NavLink
          to="/profile"
          className={({ isActive }) =>
            `rounded-full p-2.5 transition active:scale-90 ${isActive ? 'bg-[#1677F8] text-white' : 'hover:text-white'}`
          }
          aria-label="Profile"
        >
          <User className="h-5 w-5" />
        </NavLink>
      </nav>
    </div>
  );
}
