import { useCallback, useEffect, useState } from 'react';
import { Calendar, PieChart } from 'lucide-react';
import Layout from '../components/Layout';
import NutrientBar from '../components/NutrientBar';
import ProgressRing from '../components/ProgressRing';
import api from '../api/client';
import { useToast } from '../components/Toast';

export default function NutritionTrackerPage() {
  const { addToast } = useToast();
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchDay = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get(`/api/analytics/dashboard?target_date=${selectedDate}`);
      setData(res.data);
    } catch {
      addToast('Could not load nutrition tracker.', 'error');
    } finally {
      setLoading(false);
    }
  }, [selectedDate, addToast]);

  useEffect(() => {
    fetchDay();
  }, [fetchDay]);

  const goals = data?.goals || {};
  const consumed = data?.consumed || {};

  const nutrientRows = [
    { name: 'Calories', val: consumed.calories || 0, target: goals.calories_target || 2000, unit: 'kcal' },
    { name: 'Protein', val: consumed.protein_g || 0, target: goals.protein_g || 90, unit: 'g' },
    { name: 'Carbohydrates', val: consumed.carbs_g || 0, target: goals.carbs_g || 220, unit: 'g' },
    { name: 'Total Fat', val: consumed.fat_g || 0, target: goals.fat_g || 65, unit: 'g' },
    { name: 'Dietary Fiber', val: consumed.fiber_g || 0, target: goals.fiber_g || 30, unit: 'g' },
    { name: 'Total Sugar', val: consumed.sugar_g || 0, target: goals.sugar_limit_g || 35, unit: 'g' },
    { name: 'Sodium', val: consumed.sodium_mg || 0, target: 2300, unit: 'mg' },
  ];

  return (
    <Layout
      title="Nutrition Tracker"
      subtitle="Detailed macro & nutrient intake against your daily targets"
    >
      <div className="space-y-6">
        <div className="glass-card flex flex-wrap items-center justify-between gap-4 p-5">
          <div className="flex items-center gap-3">
            <Calendar className="h-5 w-5 text-blue-600" />
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="input-field w-auto"
            />
          </div>
          <div className="flex items-center gap-2 text-xs font-bold text-blue-600">
            <PieChart className="h-4 w-4" />
            {(data?.meals || []).length} meals logged on {selectedDate}
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          <div className="glass-card flex flex-col items-center justify-center gap-5 p-6 lg:col-span-4">
            <ProgressRing
              value={consumed.calories || 0}
              max={goals.calories_target || 2000}
              size={172}
              strokeWidth={14}
              color="#2563eb"
              label={`${Math.round(consumed.calories || 0)}`}
              sublabel={`of ${goals.calories_target || 2000} kcal`}
            />
            <div className="grid w-full grid-cols-3 gap-2 text-center text-xs">
              <div className="rounded-2xl bg-blue-50 p-3 dark:bg-blue-950/40">
                <p className="font-extrabold text-blue-600">{consumed.protein_g || 0}g</p>
                <p className="text-slate-500">Protein</p>
              </div>
              <div className="rounded-2xl bg-purple-50 p-3 dark:bg-purple-950/40">
                <p className="font-extrabold text-purple-600">{consumed.carbs_g || 0}g</p>
                <p className="text-slate-500">Carbs</p>
              </div>
              <div className="rounded-2xl bg-amber-50 p-3 dark:bg-amber-950/40">
                <p className="font-extrabold text-amber-600">{consumed.fat_g || 0}g</p>
                <p className="text-slate-500">Fat</p>
              </div>
            </div>
          </div>

          <div className="glass-card p-6 lg:col-span-8">
            <h2 className="mb-4 font-display text-lg font-extrabold text-slate-900 dark:text-white">
              Nutrients Today
            </h2>
            {loading ? (
              <div className="h-56 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-800" />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-100 text-xs font-bold uppercase text-slate-400 dark:border-slate-800">
                    <tr>
                      <th className="pb-3">Substance</th>
                      <th className="pb-3">Consumed</th>
                      <th className="pb-3">Target</th>
                      <th className="pb-3 text-right">% of Target</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {nutrientRows.map((row) => {
                      const pct = row.target > 0 ? Math.round((row.val / row.target) * 100) : 0;
                      return (
                        <tr key={row.name}>
                          <td className="py-3 font-bold text-slate-800 dark:text-slate-100">{row.name}</td>
                          <td className="tabular-nums py-3 font-semibold text-slate-600 dark:text-slate-300">
                            {Math.round(row.val * 10) / 10} {row.unit}
                          </td>
                          <td className="tabular-nums py-3 text-slate-400">
                            {row.target} {row.unit}
                          </td>
                          <td className="tabular-nums py-3 text-right font-extrabold text-purple-600 dark:text-purple-400">
                            {pct}%
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        <div className="glass-card space-y-4 p-6">
          <h3 className="font-display text-base font-extrabold text-slate-900 dark:text-white">
            Macro Progress Bars
          </h3>
          <div className="grid gap-5 md:grid-cols-2">
            <NutrientBar label="Protein" value={consumed.protein_g || 0} target={goals.protein_g || 90} barColor="bg-blue-600" badgeBg="bg-blue-50 text-blue-700" />
            <NutrientBar label="Carbohydrates" value={consumed.carbs_g || 0} target={goals.carbs_g || 220} barColor="bg-purple-600" badgeBg="bg-purple-50 text-purple-700" />
            <NutrientBar label="Fat" value={consumed.fat_g || 0} target={goals.fat_g || 65} barColor="bg-amber-500" badgeBg="bg-amber-50 text-amber-700" />
            <NutrientBar label="Fiber" value={consumed.fiber_g || 0} target={goals.fiber_g || 30} barColor="bg-teal-500" badgeBg="bg-teal-50 text-teal-700" />
          </div>
        </div>
      </div>
    </Layout>
  );
}
