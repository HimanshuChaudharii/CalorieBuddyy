import { useCallback, useEffect, useState } from 'react';
import { Activity, AlertTriangle, Lightbulb, Plus, Trash2 } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import Layout from '../components/Layout';
import api from '../api/client';
import { useToast } from '../components/Toast';

export default function BloodSugarPage() {
  const { addToast } = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    value_mg_dl: 105,
    reading_type: 'Fasting',
    date: new Date().toISOString().slice(0, 10),
    time: new Date().toTimeString().slice(0, 5),
    meal_context: '',
    notes: '',
  });

  const fetchOverview = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/api/blood-sugar?days=14');
      setData(res.data);
    } catch {
      addToast('Failed to load blood sugar tracker.', 'error');
    } finally {
      setLoading(false);
    }
  }, [addToast]);

  useEffect(() => {
    fetchOverview();
  }, [fetchOverview]);

  const handleLog = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/api/blood-sugar', {
        ...form,
        value_mg_dl: Number(form.value_mg_dl),
      });
      addToast('Blood glucose reading logged.');
      setForm((prev) => ({ ...prev, meal_context: '', notes: '' }));
      fetchOverview();
    } catch (err) {
      addToast(err.response?.data?.detail || 'Could not save reading.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/api/blood-sugar/${id}`);
      addToast('Reading deleted.');
      fetchOverview();
    } catch {
      addToast('Failed to delete reading.', 'error');
    }
  };

  const summary = data?.summary || {};

  return (
    <Layout
      title="Blood Sugar Awareness"
      subtitle="Optional manual glucose logging, meal carb/sugar awareness & balanced eating tips"
    >
      <div className="space-y-6">
        {/* Prominent Medical Disclaimer */}
        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
          <div className="space-y-1">
            <p className="font-extrabold">Important Educational Disclaimer</p>
            <p>
              Food-image analysis <strong>cannot measure blood glucose</strong> or predict an individual&apos;s glucose response. CalorieBuddy does <strong>not</strong> diagnose diabetes or recommend medication changes. Always consult a qualified healthcare professional for medical guidance.
            </p>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Manual Log Form */}
          <form onSubmit={handleLog} className="glass-card space-y-4 p-6 lg:col-span-4">
            <h2 className="flex items-center gap-2 text-base font-extrabold text-slate-900 dark:text-white">
              <Plus className="h-4 w-4 text-emerald-600" />
              Log Glucose Reading (Optional)
            </h2>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                Reading Value (mg/dL)
              </label>
              <input
                type="number"
                min={20}
                max={600}
                step="1"
                required
                value={form.value_mg_dl}
                onChange={(e) => setForm({ ...form, value_mg_dl: e.target.value })}
                className="input-field"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                Reading Type
              </label>
              <select
                value={form.reading_type}
                onChange={(e) => setForm({ ...form, reading_type: e.target.value })}
                className="input-field"
              >
                <option value="Fasting">Fasting</option>
                <option value="Pre-Meal">Pre-Meal</option>
                <option value="Post-Meal">Post-Meal (1-2 hr)</option>
                <option value="Bedtime">Bedtime</option>
                <option value="Random">Random</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-xs font-bold">Date</label>
                <input
                  type="date"
                  required
                  value={form.date}
                  onChange={(e) => setForm({ ...form, date: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold">Time</label>
                <input
                  type="time"
                  required
                  value={form.time}
                  onChange={(e) => setForm({ ...form, time: e.target.value })}
                  className="input-field"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                Meal Context (Optional)
              </label>
              <input
                value={form.meal_context}
                onChange={(e) => setForm({ ...form, meal_context: e.target.value })}
                placeholder="e.g., 2 hrs after Dal & Roti"
                className="input-field"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                Notes (Optional)
              </label>
              <input
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="Energy level, post-meal walk..."
                className="input-field"
              />
            </div>

            <button type="submit" disabled={saving} className="btn-primary w-full">
              {saving ? 'Saving...' : 'Save Reading'}
            </button>
          </form>

          {/* Summary & Charts */}
          <div className="space-y-6 lg:col-span-8">
            <div className="grid gap-4 sm:grid-cols-4">
              <div className="glass-card p-4">
                <p className="text-xs font-bold text-slate-500">Avg Fasting</p>
                <p className="mt-1 text-xl font-extrabold text-emerald-600">
                  {summary.avg_fasting_mg_dl ? `${summary.avg_fasting_mg_dl} mg/dL` : '--'}
                </p>
              </div>
              <div className="glass-card p-4">
                <p className="text-xs font-bold text-slate-500">Avg Post-Meal</p>
                <p className="mt-1 text-xl font-extrabold text-teal-600">
                  {summary.avg_post_meal_mg_dl ? `${summary.avg_post_meal_mg_dl} mg/dL` : '--'}
                </p>
              </div>
              <div className="glass-card p-4">
                <p className="text-xs font-bold text-slate-500">Today&apos;s Carbs</p>
                <p className="mt-1 text-xl font-extrabold text-amber-600">
                  {summary.today_carbs_g || 0} g
                </p>
              </div>
              <div className="glass-card p-4">
                <p className="text-xs font-bold text-slate-500">Today&apos;s Sugar</p>
                <p className="mt-1 text-xl font-extrabold text-purple-600">
                  {summary.today_sugar_g || 0} g
                </p>
              </div>
            </div>

            <div className="glass-card p-5">
              <h3 className="mb-3 flex items-center gap-2 text-sm font-extrabold text-slate-900 dark:text-white">
                <Activity className="h-4 w-4 text-emerald-600" />
                Glucose Readings History (mg/dL)
              </h3>
              {(data?.chart_series || []).length === 0 ? (
                <p className="py-12 text-center text-xs text-slate-400">
                  {loading ? 'Loading...' : 'Log a fasting or post-meal reading to view your trend chart.'}
                </p>
              ) : (
                <div className="h-60">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={data.chart_series}>
                      <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                      <XAxis dataKey="date" tick={{ fontSize: 11 }} tickFormatter={(v) => v.slice(5)} />
                      <YAxis tick={{ fontSize: 11 }} domain={['auto', 'auto']} />
                      <Tooltip />
                      <Line
                        type="monotone"
                        dataKey="value_mg_dl"
                        name="Glucose (mg/dL)"
                        stroke="#10b981"
                        strokeWidth={2.5}
                        dot={{ r: 4 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            <div className="glass-card p-5">
              <h3 className="mb-3 text-sm font-extrabold text-slate-900 dark:text-white">
                Estimated Daily Carbohydrate &amp; Sugar Intake (from Meal Diary)
              </h3>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data?.carb_sugar_series || []}>
                    <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                    <XAxis dataKey="date" tick={{ fontSize: 11 }} tickFormatter={(v) => v.slice(5)} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="carbs_g" name="Carbs (g)" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="sugar_g" name="Sugar (g)" fill="#a855f7" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="fiber_g" name="Fiber (g)" fill="#14b8a6" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>

        {/* Educational Tips & History List */}
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="glass-card p-5">
            <h3 className="mb-3 flex items-center gap-2 text-base font-extrabold text-slate-900 dark:text-white">
              <Lightbulb className="h-4 w-4 text-emerald-600" />
              Balanced Meal Educational Tips
            </h3>
            <div className="space-y-3">
              {(data?.tips || []).map((tip) => (
                <div key={tip.title} className="rounded-xl bg-emerald-50/70 p-3.5 dark:bg-slate-800/60">
                  <p className="text-sm font-bold text-emerald-900 dark:text-emerald-300">{tip.title}</p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">{tip.detail}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="glass-card p-5">
            <h3 className="mb-3 text-base font-extrabold text-slate-900 dark:text-white">
              Recent Glucose Logs
            </h3>
            {(data?.logs || []).length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-400">No readings recorded yet.</p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {data.logs.map((log) => (
                  <div key={log.id} className="flex items-center justify-between py-2.5">
                    <div>
                      <p className="text-sm font-bold text-slate-900 dark:text-white">
                        {log.value_mg_dl} mg/dL{' '}
                        <span className="ml-1.5 rounded-md bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                          {log.reading_type}
                        </span>
                      </p>
                      <p className="text-xs text-slate-500">
                        {log.date} at {log.time} {log.meal_context ? `• ${log.meal_context}` : ''}
                      </p>
                    </div>
                    <button
                      onClick={() => handleDelete(log.id)}
                      className="rounded-lg p-1.5 text-slate-400 hover:text-rose-500"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}
