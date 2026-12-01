import { useState } from 'react';
import { Bell, Download, Moon, Save, Shield, Sun } from 'lucide-react';
import Layout from '../components/Layout';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../components/Toast';

export default function SettingsPage() {
  const { user, updateUserState } = useAuth();
  const { theme, setTheme } = useTheme();
  const { addToast } = useToast();

  const existing = user?.settings || {};
  const [form, setForm] = useState({
    theme: existing.theme || theme,
    unit_system: existing.unit_system || 'metric',
    glucose_unit: existing.glucose_unit || 'mg/dL',
    reminders_enabled: existing.reminders_enabled ?? true,
    water_reminder_interval_min: existing.water_reminder_interval_min || 90,
    meal_reminder_times: existing.meal_reminder_times || {
      Breakfast: '08:30',
      Lunch: '13:00',
      'Evening Snacks': '17:30',
      Dinner: '20:00',
    },
  });
  const [saving, setSaving] = useState(false);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await api.put('/api/profile/settings', {
        ...form,
        water_reminder_interval_min: Number(form.water_reminder_interval_min),
      });
      setTheme(form.theme);
      updateUserState({ ...user, settings: data.settings }, null);
      addToast('Preferences saved!');
    } catch {
      addToast('Could not save settings.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleEnableBrowserNotifs = async () => {
    if (!('Notification' in window)) {
      addToast('Browser notifications are not supported in this browser.', 'info');
      return;
    }
    const perm = await Notification.requestPermission();
    if (perm === 'granted') {
      new Notification('CalorieBuddy Reminders Active', {
        body: 'We will gently remind you to log your meals and stay hydrated!',
      });
      addToast('Browser notifications enabled!');
    } else {
      addToast('Browser notification permission was denied.', 'info');
    }
  };

  const handleExport = async (type) => {
    try {
      const res = await api.get(`/api/export/${type}`, { responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download =
        type === 'csv' ? 'nutriscan-nutrition-report.csv' : 'nutriscan-account-export.json';
      a.click();
      URL.revokeObjectURL(url);
      addToast(`Exported ${type.toUpperCase()} data!`);
    } catch {
      addToast('Export failed.', 'error');
    }
  };

  return (
    <Layout title="Settings" subtitle="Theme, units, smart reminders & private data export">
      <div className="mx-auto max-w-4xl space-y-6">
        <form onSubmit={handleSave} className="glass-card space-y-6 p-6">
          <div>
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white">Appearance</h2>
            <p className="text-xs text-slate-500">Choose light or dark mode across CalorieBuddy.</p>
            <div className="mt-3 grid max-w-sm grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  setForm({ ...form, theme: 'light' });
                  setTheme('light');
                }}
                className={`flex items-center justify-center gap-2 rounded-xl border p-3 text-sm font-bold transition ${
                  form.theme === 'light'
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
                    : 'border-slate-200 dark:border-slate-700'
                }`}
              >
                <Sun className="h-4 w-4" />
                Light Mode
              </button>
              <button
                type="button"
                onClick={() => {
                  setForm({ ...form, theme: 'dark' });
                  setTheme('dark');
                }}
                className={`flex items-center justify-center gap-2 rounded-xl border p-3 text-sm font-bold transition ${
                  form.theme === 'dark'
                    ? 'border-emerald-500 bg-emerald-950/60 text-emerald-300'
                    : 'border-slate-200 dark:border-slate-700'
                }`}
              >
                <Moon className="h-4 w-4" />
                Dark Mode
              </button>
            </div>
          </div>

          <div className="border-t border-slate-100 pt-5 dark:border-slate-800">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="flex items-center gap-2 text-base font-extrabold text-slate-900 dark:text-white">
                  <Bell className="h-4 w-4 text-emerald-600" />
                  Notifications &amp; Reminders
                </h2>
                <p className="text-xs text-slate-500">Configure meal logging and hydration reminder times.</p>
              </div>
              <button type="button" onClick={handleEnableBrowserNotifs} className="btn-secondary text-xs">
                Test Browser Notification
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <label className="flex items-center gap-2 text-sm font-semibold">
                <input
                  type="checkbox"
                  checked={form.reminders_enabled}
                  onChange={(e) => setForm({ ...form, reminders_enabled: e.target.checked })}
                  className="h-4 w-4 rounded text-emerald-600"
                />
                Enable daily meal &amp; water reminders
              </label>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {Object.entries(form.meal_reminder_times).map(([meal, tm]) => (
                  <div key={meal}>
                    <label className="mb-1 block text-xs font-bold">{meal}</label>
                    <input
                      type="time"
                      value={tm}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          meal_reminder_times: { ...form.meal_reminder_times, [meal]: e.target.value },
                        })
                      }
                      className="input-field"
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="flex justify-end border-t border-slate-100 pt-5 dark:border-slate-800">
            <button type="submit" disabled={saving} className="btn-primary">
              <Save className="h-4 w-4" />
              {saving ? 'Saving...' : 'Save Settings'}
            </button>
          </div>
        </form>

        {/* Data Export & Privacy */}
        <div className="glass-card space-y-4 p-6">
          <div className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-emerald-600" />
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
              Data Export &amp; Privacy
            </h2>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            All meals, blood glucose logs, habits, and chat history are strictly scoped to your authenticated account ({user?.email}). Download a copy anytime.
          </p>
          <div className="flex flex-wrap gap-3">
            <button onClick={() => handleExport('csv')} className="btn-secondary">
              <Download className="h-4 w-4" />
              Export Nutrition CSV
            </button>
            <button onClick={() => handleExport('json')} className="btn-secondary">
              <Download className="h-4 w-4" />
              Export Full Account JSON
            </button>
          </div>
        </div>
      </div>
    </Layout>
  );
}
