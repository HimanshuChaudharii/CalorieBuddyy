import { useCallback, useEffect, useMemo, useState } from 'react';
import { Calendar, Clock, Edit2, Heart, LayoutGrid, Plus, Trash2 } from 'lucide-react';
import Layout from '../components/Layout';
import MealModal from '../components/MealModal';
import api, { resolveMediaUrl } from '../api/client';
import { useToast } from '../components/Toast';

const CATEGORIES = ['Breakfast', 'Lunch', 'Evening Snacks', 'Dinner'];

function getWeekDays(centerIso) {
  const base = new Date(`${centerIso}T12:00:00`);
  const sunday = new Date(base);
  sunday.setDate(base.getDate() - base.getDay());
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(sunday);
    d.setDate(sunday.getDate() + i);
    return {
      iso: d.toISOString().slice(0, 10),
      short: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][i],
      dayNum: d.getDate(),
    };
  });
}

export default function FoodDiaryPage() {
  const { addToast } = useToast();
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [meals, setMeals] = useState([]);
  const [totals, setTotals] = useState({});
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState('categories'); // categories | timeline

  const [modalOpen, setModalOpen] = useState(false);
  const [editingMeal, setEditingMeal] = useState(null);
  const [modalCategory, setModalCategory] = useState('Breakfast');

  const weekDays = useMemo(() => getWeekDays(selectedDate), [selectedDate]);

  const fetchMeals = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/api/meals?meal_date=${selectedDate}`);
      setMeals(data.meals || []);
      setTotals(data.totals || {});
    } catch {
      addToast('Failed to load food diary.', 'error');
    } finally {
      setLoading(false);
    }
  }, [selectedDate, addToast]);

  useEffect(() => {
    fetchMeals();
  }, [fetchMeals]);

  const handleDelete = async (id) => {
    try {
      await api.delete(`/api/meals/${id}`);
      addToast('Meal removed from diary.');
      fetchMeals();
    } catch {
      addToast('Failed to delete meal.', 'error');
    }
  };

  const handleToggleFavorite = async (id) => {
    try {
      await api.patch(`/api/meals/${id}/favorite`);
      fetchMeals();
    } catch {
      addToast('Could not update favorite.', 'error');
    }
  };

  const openAddForCategory = (cat) => {
    setEditingMeal(null);
    setModalCategory(cat);
    setModalOpen(true);
  };

  return (
    <Layout title="My Food Diary" subtitle="Daily meals, timeline & complete nutrition history">
      <div className="space-y-6">
        {/* Top Week Strip + View Switcher + Macro Summary */}
        <div className="glass-card space-y-4 p-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-1.5 overflow-x-auto">
              {weekDays.map((d) => {
                const active = d.iso === selectedDate;
                return (
                  <button
                    key={d.iso}
                    onClick={() => setSelectedDate(d.iso)}
                    className={`flex min-w-[44px] flex-col items-center rounded-2xl px-2.5 py-2 text-xs font-bold transition ${
                      active
                        ? 'bg-slate-900 text-white shadow-sm dark:bg-emerald-600'
                        : 'text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
                    }`}
                  >
                    <span className="text-[10px] opacity-75">{d.short}</span>
                    <span className="text-sm font-extrabold">{d.dayNum}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-emerald-600" />
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="input-field w-auto py-1.5 text-xs"
                />
              </div>

              <div className="flex rounded-2xl bg-slate-100 p-1 dark:bg-slate-800">
                <button
                  onClick={() => setViewMode('categories')}
                  className={`flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                    viewMode === 'categories'
                      ? 'bg-white text-slate-900 shadow-2xs dark:bg-slate-900 dark:text-white'
                      : 'text-slate-500'
                  }`}
                >
                  <LayoutGrid className="h-3.5 w-3.5" />
                  Categories
                </button>
                <button
                  onClick={() => setViewMode('timeline')}
                  className={`flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                    viewMode === 'timeline'
                      ? 'bg-white text-slate-900 shadow-2xs dark:bg-slate-900 dark:text-white'
                      : 'text-slate-500'
                  }`}
                >
                  <Clock className="h-3.5 w-3.5" />
                  Timeline
                </button>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5 border-t border-slate-100 pt-3 text-xs font-bold dark:border-slate-800">
            <span className="rounded-xl bg-lime-50 px-3 py-1.5 text-lime-700 dark:bg-lime-950/60 dark:text-lime-300">
              {totals.calories || 0} kcal
            </span>
            <span className="rounded-xl bg-rose-50 px-3 py-1.5 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
              P: {totals.protein_g || 0}g
            </span>
            <span className="rounded-xl bg-sky-50 px-3 py-1.5 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300">
              C: {totals.carbs_g || 0}g
            </span>
            <span className="rounded-xl bg-amber-50 px-3 py-1.5 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
              F: {totals.fat_g || 0}g
            </span>
            <span className="rounded-xl bg-teal-50 px-3 py-1.5 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300">
              Fiber: {totals.fiber_g || 0}g
            </span>
            <span className="rounded-xl bg-purple-50 px-3 py-1.5 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300">
              Sugar: {totals.sugar_g || 0}g
            </span>
          </div>
        </div>

        {viewMode === 'timeline' ? (
          <div className="glass-card p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                Chronological Meal Timeline
              </h2>
              <button onClick={() => openAddForCategory('Lunch')} className="btn-primary py-2 text-xs">
                <Plus className="h-3.5 w-3.5" />
                Log Meal
              </button>
            </div>
            {meals.length === 0 ? (
              <p className="py-10 text-center text-sm text-slate-400">
                No meals logged for {selectedDate}.
              </p>
            ) : (
              <div className="relative space-y-4 pl-6 before:absolute before:bottom-2 before:left-2 before:top-2 before:w-0.5 before:bg-slate-200 dark:before:bg-slate-800">
                {meals.map((meal) => (
                  <div
                    key={meal.id}
                    className="relative flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/40"
                  >
                    <span className="absolute -left-[22px] h-3 w-3 rounded-full border-2 border-white bg-lime-500 dark:border-slate-900" />
                    <div className="flex items-center gap-3">
                      <span className="rounded-xl bg-white px-2.5 py-1 text-xs font-extrabold text-slate-600 shadow-2xs dark:bg-slate-900 dark:text-slate-300">
                        {meal.meal_time}
                      </span>
                      <div>
                        <p className="text-sm font-extrabold text-slate-900 dark:text-white">
                          {meal.food_name}
                        </p>
                        <p className="text-xs text-slate-500">
                          <span className="font-bold text-lime-600">{meal.calories} kcal</span> &middot; P {meal.protein_g}g &middot; F {meal.fat_g}g &middot; C {meal.carbs_g}g &middot; {meal.serving_grams}g
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => {
                          setEditingMeal(meal);
                          setModalOpen(true);
                        }}
                        className="rounded-xl p-2 text-slate-400 hover:bg-white hover:text-emerald-600 dark:hover:bg-slate-700"
                      >
                        <Edit2 className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(meal.id)}
                        className="rounded-xl p-2 text-slate-400 hover:bg-white hover:text-rose-500 dark:hover:bg-slate-700"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2">
            {CATEGORIES.map((category) => {
              const catMeals = meals.filter((m) => m.category === category);
              const catCalories = Math.round(
                catMeals.reduce((sum, m) => sum + Number(m.calories || 0), 0)
              );
              return (
                <div key={category} className="glass-card flex flex-col p-5">
                  <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
                    <div>
                      <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                        {category}
                      </h2>
                      <p className="text-xs font-bold text-lime-600">{catCalories} kcal</p>
                    </div>
                    <button
                      onClick={() => openAddForCategory(category)}
                      className="btn-secondary px-3 py-1.5 text-xs"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add Food
                    </button>
                  </div>

                  {loading ? (
                    <p className="py-6 text-center text-xs text-slate-400">Loading...</p>
                  ) : catMeals.length === 0 ? (
                    <p className="py-6 text-center text-xs text-slate-400">
                      No {category.toLowerCase()} logged for {selectedDate}.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {catMeals.map((meal) => (
                        <div
                          key={meal.id}
                          className="flex items-start justify-between gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/40"
                        >
                          <div className="flex min-w-0 items-start gap-3">
                            {meal.image_url && (
                              <img
                                src={resolveMediaUrl(meal.image_url)}
                                alt={meal.food_name}
                                className="h-12 w-12 shrink-0 rounded-xl object-cover"
                              />
                            )}
                            <div className="min-w-0">
                              <p className="truncate text-sm font-extrabold text-slate-900 dark:text-white">
                                {meal.food_name}
                              </p>
                              <p className="text-xs text-slate-500 dark:text-slate-400">
                                {meal.meal_time} &middot; {meal.serving_grams}g &middot;{' '}
                                <span className="font-bold text-lime-600">{meal.calories} kcal</span>
                              </p>
                              <p className="mt-0.5 text-[11px] text-slate-500">
                                P: {meal.protein_g}g &middot; C: {meal.carbs_g}g &middot; F: {meal.fat_g}g &middot; Fiber: {meal.fiber_g}g
                              </p>
                            </div>
                          </div>

                          <div className="flex shrink-0 items-center gap-1">
                            <button
                              onClick={() => handleToggleFavorite(meal.id)}
                              className={`rounded-lg p-1.5 transition ${
                                meal.is_favorite ? 'text-rose-500' : 'text-slate-400 hover:text-rose-500'
                              }`}
                            >
                              <Heart className={`h-4 w-4 ${meal.is_favorite ? 'fill-rose-500' : ''}`} />
                            </button>
                            <button
                              onClick={() => {
                                setEditingMeal(meal);
                                setModalOpen(true);
                              }}
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-white hover:text-emerald-600 dark:hover:bg-slate-700"
                            >
                              <Edit2 className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => handleDelete(meal.id)}
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-white hover:text-rose-500 dark:hover:bg-slate-700"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      <MealModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSaved={fetchMeals}
        initialMeal={editingMeal}
        defaultDate={selectedDate}
        defaultCategory={modalCategory}
      />
    </Layout>
  );
}
