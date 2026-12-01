import { NavLink, Link } from 'react-router-dom';
import {
  LayoutDashboard,
  Camera,
  BookOpen,
  PieChart,
  Bot,
  Activity,
  Droplets,
  Sparkles,
  BarChart3,
  User,
  Settings,
  ChevronLeft,
  ChevronRight,
  Crown,
  X,
} from 'lucide-react';

export const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/scan', label: 'Scan Your Food', icon: Camera },
  { to: '/diary', label: 'My Food Diary', icon: BookOpen },
  { to: '/nutrition-tracker', label: 'Nutrition Tracker', icon: PieChart },
  { to: '/assistant', label: 'AI Nutrition Assistant', icon: Bot },
  { to: '/blood-sugar', label: 'Blood Sugar Tracker', icon: Activity },
  { to: '/water-tracker', label: 'Water Tracker', icon: Droplets },
  { to: '/habits', label: 'Healthy Habits', icon: Sparkles },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/profile', label: 'My Profile', icon: User },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export default function Sidebar({ open, onClose, collapsed, onToggleCollapse }) {
  return (
    <>
      {open && (
        <div
          onClick={onClose}
          className="fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-xs transition-opacity lg:hidden"
        />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex flex-col border-r border-white/60 bg-white/80 shadow-[4px_0_24px_rgba(15,23,42,0.03)] backdrop-blur-xl transition-all duration-300 ease-out dark:border-r-white/[0.06] dark:bg-[#14151A]/90 dark:shadow-[8px_0_40px_rgba(0,0,0,0.65)] lg:static lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        } ${collapsed ? 'lg:w-20' : 'lg:w-64'} w-64`}
      >
        {/* Brand Logo Header -> links directly to Landing Page (/) */}
        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-4 dark:border-slate-800">
          <Link to="/" title="Back to Home Page" className="flex items-center gap-2.5 overflow-hidden">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#1677F8] to-emerald-500 text-white shadow-md shadow-blue-500/25">
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z" />
                <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" />
              </svg>
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <span className="font-display block truncate text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">
                  Calorie<span className="text-[#3B66F5]">Buddy</span>
                </span>
                <p className="truncate text-[10px] font-semibold text-slate-400">
                  Eat Smart. Live Healthy.
                </p>
              </div>
            )}
          </Link>

          <button
            onClick={onClose}
            className="rounded-xl p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 lg:hidden"
            aria-label="Close sidebar"
          >
            <X className="h-5 w-5" />
          </button>

          <button
            onClick={onToggleCollapse}
            className="hidden rounded-xl border border-slate-200 p-1 text-slate-400 transition hover:border-blue-300 hover:text-[#1677F8] dark:border-slate-700 lg:flex"
            aria-label="Toggle sidebar width"
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        </div>

        {/* 12 Sidebar Navigation Items */}
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={onClose}
              title={collapsed ? label : undefined}
              className={({ isActive }) =>
                `group flex items-center gap-3 rounded-2xl px-3 py-2.5 text-[13px] font-semibold transition-all duration-200 active:scale-95 ${
                  isActive
                    ? 'bg-[#3B66F5] text-white shadow-[0_8px_20px_-4px_rgba(59,102,245,0.5)]'
                    : 'text-slate-600 hover:translate-x-1 hover:bg-white/80 hover:text-[#3B66F5] dark:text-[#8E92A0] dark:hover:bg-white/[0.05] dark:hover:text-white'
                } ${collapsed ? 'justify-center px-2 hover:translate-x-0' : ''}`
              }
            >
              <Icon className="h-4.5 w-4.5 shrink-0 transition-transform duration-200 group-hover:scale-110" />
              {!collapsed && <span className="truncate">{label}</span>}
            </NavLink>
          ))}
        </nav>

        {/* Bottom Premium Upgrade Card */}
        {!collapsed && (
          <div className="p-3">
            <div className="rounded-2xl border border-blue-100 bg-gradient-to-br from-[#F5F8FF] to-purple-50/70 p-4 text-center dark:border-white/[0.06] dark:from-[#1E2028] dark:to-[#16171D]">
              <div className="mx-auto mb-2 flex h-9 w-9 items-center justify-center rounded-xl bg-amber-100 text-amber-500 dark:bg-[#3B66F5]/20 dark:text-[#60A5FA]">
                <Crown className="h-5 w-5" />
              </div>
              <p className="font-display text-sm font-extrabold text-slate-900 dark:text-white">
                Go Premium
              </p>
              <p className="mt-0.5 text-[11px] leading-snug text-slate-500 dark:text-[#8E92A0]">
                Unlock AI meal plans, advanced analytics &amp; insights.
              </p>
              <Link
                to="/settings"
                className="mt-3 inline-flex w-full items-center justify-center rounded-full bg-[#3B66F5] px-3 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[#2F58E0]"
              >
                Upgrade Now &rarr;
              </Link>
            </div>
          </div>
        )}
      </aside>
    </>
  );
}
