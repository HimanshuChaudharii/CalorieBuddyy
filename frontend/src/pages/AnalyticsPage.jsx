import { useCallback, useEffect, useState } from 'react';
import { Download, Filter } from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import Layout from '../components/Layout';
import api from '../api/client';
import { useToast } from '../components/Toast';

const MACRO_COLORS = ['#3b82f6', '#f59e0b', '#f43f5e'];

export default function AnalyticsPage() {
  const { addToast } = useToast();
  const [rangeMode, setRangeMode] = useState('7');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchReport = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (rangeMode === 'custom' && startDate && endDate) {
        params.set('start_date', startDate);
        params.set('end_date', endDate);
      } else {
        params.set('days', rangeMode === 'custom' ? '7' : rangeMode);
      }
      const { data } = await api.get(`/api/analytics/reports?${params.toString()}`);
      setReport(data);
    } catch {
      addToast('Could not load nutrition analytics.', 'error');
    } finally {
      setLoading(false);
    }
  }, [rangeMode, startDate, endDate, addToast]);

  useEffect(() => {
    if (rangeMode !== 'custom' || (startDate && endDate)) {
      fetchReport();
    }
  }, [fetchReport, rangeMode, startDate, endDate]);

  const handleDownloadCsv = async () => {
    try {
      const res = await api.get('/api/export/csv', { responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'nutriscan-nutrition-report.csv';
      a.click();
      URL.revokeObjectURL(url);
      addToast('Downloaded CSV nutrition report!');
    } catch {
      addToast('Failed to export CSV report.', 'error');
    }
  };

  const summary = report?.summary || {};
  const series = report?.daily_series || [];

  return (
    <Layout
      title="Nutrition Analytics & Reports"
      subtitle="Weekly and monthly calorie, macro, fiber & sugar trends"
    >
      <div className="space-y-6">
        {/* Filter Bar */}
        <div className="glass-card flex flex-wrap items-center justify-between gap-4 p-5">
          <div className="flex flex-wrap items-center gap-2">
            <Filter className="h-4 w-4 text-emerald-600" />
            {[
              { id: '7', label: '7 Days' },
              { id: '30', label: '30 Days' },
              { id: '90', label: '90 Days' },
              { id: 'custom', label: 'Custom Dates' },
            ].map((opt) => (
              <button
                key={opt.id}
                onClick={() => setRangeMode(opt.id)}
                className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                  rangeMode === opt.id
                    ? 'bg-[#1677F8] text-white shadow-sm'
                    : 'bg-[#F5F8FF] text-slate-600 hover:bg-blue-100 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {opt.label}
              </button>
            ))}

            {rangeMode === 'custom' && (
              <div className="flex items-center gap-2">
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="input-field w-auto py-1.5 text-xs"
                />
                <span className="text-xs text-slate-400">to</span>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="input-field w-auto py-1.5 text-xs"
                />
              </div>
            )}
          </div>

          <button onClick={handleDownloadCsv} className="btn-primary text-xs">
            <Download className="h-4 w-4" />
            Download CSV Report
          </button>
        </div>

        {/* Summary KPI Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: 'Avg Daily Calories', value: `${summary.avg_daily_calories || 0} kcal`, sub: `Target: ${summary.calorie_target || 2000} kcal` },
            { label: 'Avg Daily Protein', value: `${summary.avg_daily_protein_g || 0} g`, sub: `Target: ${summary.protein_target_g || 90} g` },
            { label: 'Goal Completion', value: `${summary.goal_completion_pct || 0}%`, sub: `${summary.days_logged || 0} days logged` },
            { label: 'Total Fiber / Sugar', value: `${summary.total_fiber_g || 0}g / ${summary.total_sugar_g || 0}g`, sub: `${summary.total_meals || 0} meals in range` },
          ].map((kpi) => (
            <div key={kpi.label} className="glass-card p-5">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {kpi.label}
              </p>
              <p className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">
                {kpi.value}
              </p>
              <p className="mt-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                {kpi.sub}
              </p>
            </div>
          ))}
        </div>

        {loading && !report ? (
          <div className="glass-card h-80 animate-pulse" />
        ) : (
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Daily Calorie Consumption vs Target */}
            <div className="glass-card p-5">
              <h3 className="mb-4 text-sm font-extrabold text-slate-900 dark:text-white">
                Daily Calorie Consumption vs Target
              </h3>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={series}>
                    <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                    <XAxis dataKey="date" tick={{ fontSize: 11 }} tickFormatter={(v) => v.slice(5)} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="calories" name="Calories (kcal)" fill="#10b981" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="calorie_target" name="Target" fill="#cbd5e1" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Calorie & Protein Trend */}
            <div className="glass-card p-5">
              <h3 className="mb-4 text-sm font-extrabold text-slate-900 dark:text-white">
                Protein Consumption Trend (g)
              </h3>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={series}>
                    <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                    <XAxis dataKey="date" tick={{ fontSize: 11 }} tickFormatter={(v) => v.slice(5)} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Area
                      type="monotone"
                      dataKey="protein_g"
                      name="Protein (g)"
                      stroke="#3b82f6"
                      fill="#3b82f6"
                      fillOpacity={0.2}
                      strokeWidth={2.5}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Carb & Fat Distribution */}
            <div className="glass-card p-5">
              <h3 className="mb-4 text-sm font-extrabold text-slate-900 dark:text-white">
                Macronutrient Energy Distribution (kcal)
              </h3>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={report?.macro_distribution || []}
                      dataKey="calories"
                      nameKey="name"
                      innerRadius={56}
                      outerRadius={90}
                      paddingAngle={4}
                    >
                      {(report?.macro_distribution || []).map((_, idx) => (
                        <Cell key={idx} fill={MACRO_COLORS[idx % MACRO_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(val) => `${val} kcal`} />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Fiber & Sugar Trend */}
            <div className="glass-card p-5">
              <h3 className="mb-4 text-sm font-extrabold text-slate-900 dark:text-white">
                Fiber &amp; Sugar Consumption (g)
              </h3>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={series}>
                    <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                    <XAxis dataKey="date" tick={{ fontSize: 11 }} tickFormatter={(v) => v.slice(5)} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Legend />
                    <Line type="monotone" dataKey="fiber_g" name="Fiber (g)" stroke="#14b8a6" strokeWidth={2.5} />
                    <Line type="monotone" dataKey="sugar_g" name="Sugar (g)" stroke="#a855f7" strokeWidth={2.5} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        )}

        {/* Meal History Table */}
        <div className="glass-card overflow-hidden p-5">
          <h3 className="mb-4 text-base font-extrabold text-slate-900 dark:text-white">
            Meal History ({report?.range?.start_date} to {report?.range?.end_date})
          </h3>
          {(report?.meal_history || []).length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-400">
              No meals logged in this date range yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="border-b border-slate-200 text-xs uppercase text-slate-500 dark:border-slate-800">
                  <tr>
                    <th className="pb-2.5 pr-4">Date</th>
                    <th className="pb-2.5 pr-4">Category</th>
                    <th className="pb-2.5 pr-4">Food</th>
                    <th className="pb-2.5 pr-4">Calories</th>
                    <th className="pb-2.5 pr-4">P / C / F (g)</th>
                    <th className="pb-2.5">Fiber / Sugar (g)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {report.meal_history.map((m) => (
                    <tr key={m.id}>
                      <td className="py-2.5 pr-4 font-medium text-slate-600 dark:text-slate-300">
                        {m.meal_date}
                      </td>
                      <td className="py-2.5 pr-4">
                        <span className="rounded-lg bg-emerald-50 px-2 py-0.5 text-xs font-bold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                          {m.category}
                        </span>
                      </td>
                      <td className="py-2.5 pr-4 font-bold text-slate-900 dark:text-white">
                        {m.food_name}
                      </td>
                      <td className="py-2.5 pr-4 font-bold text-emerald-600">{m.calories} kcal</td>
                      <td className="py-2.5 pr-4 text-slate-600 dark:text-slate-300">
                        {m.protein_g} / {m.carbs_g} / {m.fat_g}
                      </td>
                      <td className="py-2.5 text-slate-600 dark:text-slate-300">
                        {m.fiber_g} / {m.sugar_g}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
