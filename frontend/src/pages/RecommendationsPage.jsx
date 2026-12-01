import { useEffect, useState } from 'react';
import { Calendar, Clock, Plus, RefreshCw, Sparkles, UtensilsCrossed } from 'lucide-react';
import Layout from '../components/Layout';
import api from '../api/client';
import { useToast } from '../components/Toast';

const CATEGORY_MAP = {
  Breakfast: 'Breakfast',
  Lunch: 'Lunch',
  'Healthy Snacks': 'Evening Snacks',
  Dinner: 'Dinner',
};

const MEAL_IMAGES = {
  Breakfast: 'https://images.unsplash.com/photo-1517673132405-a56a62b18caf?auto=format&fit=crop&w=500&q=75',
  Lunch: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=500&q=75',
  'Healthy Snacks': 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=500&q=75',
  Dinner: 'https://images.unsplash.com/photo-1585937421612-70a008356fbe?auto=format&fit=crop&w=500&q=75',
};

const WEEK_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export default function RecommendationsPage() {
  const { addToast } = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loggingId, setLoggingId] = useState('');
  const [selectedDay, setSelectedDay] = useState('Mon');
  const [dietFilter, setDietFilter] = useState('All');
  const [rotationSeed, setRotationSeed] = useState(0);

  const loadPlan = () => {
    setLoading(true);
    api.get('/api/recommendations')
      .then((res) => setData(res.data))
      .catch(() => addToast('Could not load meal planner.', 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadPlan();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleQuickLog = async (meal) => {
    setLoggingId(meal.id);
    try {
      await api.post('/api/meals', {
        food_name: meal.name,
        category: CATEGORY_MAP[meal.meal_type] || 'Lunch',
        meal_date: new Date().toISOString().slice(0, 10),
        meal_time: new Date().toTimeString().slice(0, 5),
        serving_grams: meal.serving_grams,
        calories: meal.calories,
        protein_g: meal.protein_g,
        carbs_g: meal.carbs_g,
        fat_g: meal.fat_g,
        fiber_g: meal.fiber_g,
        sugar_g: meal.sugar_g,
        sodium_mg: 300,
        source: 'recommendation',
      });
      addToast(`Added "${meal.name}" to today's Food Diary!`);
    } catch {
      addToast('Failed to log meal.', 'error');
    } finally {
      setLoggingId('');
    }
  };

  const ctx = data?.context || {};
  const recs = data?.recommendations || {};

  const filterMeal = (item) => {
    if (dietFilter === 'All') return true;
    return (item.dietary || []).includes(dietFilter);
  };

  return (
    <Layout
      title="Meal Planner"
      subtitle="Weekly AI-curated Indian & balanced meals tailored to your calories and macros"
    >
      <div className="space-y-6">
        {/* Top Controls: Weekly Calendar + Diet Filter + Generate AI Plan */}
        <div className="glass-card flex flex-wrap items-center justify-between gap-4 p-5">
          <div className="flex items-center gap-1.5 overflow-x-auto">
            <Calendar className="mr-1 h-4 w-4 shrink-0 text-[#1677F8]" />
            {WEEK_DAYS.map((day) => (
              <button
                key={day}
                onClick={() => setSelectedDay(day)}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                  selectedDay === day
                    ? 'bg-[#1677F8] text-white shadow-sm'
                    : 'bg-[#F5F8FF] text-slate-600 hover:bg-blue-100 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {day}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {['All', 'Vegetarian', 'Vegan', 'Non-Vegetarian'].map((f) => (
              <button
                key={f}
                onClick={() => setDietFilter(f)}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                  dietFilter === f
                    ? 'bg-purple-600 text-white'
                    : 'border border-slate-200 bg-white text-slate-600 hover:border-blue-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {f}
              </button>
            ))}
            <button
              onClick={() => {
                setRotationSeed((s) => s + 1);
                loadPlan();
                addToast(`Generated fresh AI meal plan for ${selectedDay}!`);
              }}
              className="btn-primary text-xs"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Generate AI Meal Plan
            </button>
          </div>
        </div>

        {/* Context Banner */}
        <div className="rounded-[18px] bg-gradient-to-r from-[#1677F8] via-indigo-600 to-purple-600 p-5 text-white shadow-lg">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-blue-100">
                {selectedDay} Plan &middot; {ctx.health_goal} &middot; {ctx.dietary_preference}
              </p>
              <h2 className="mt-1 font-display text-xl font-extrabold">
                Remaining Budget: {ctx.remaining_calories ?? 0} kcal &middot; {ctx.remaining_protein_g ?? 0}g Protein
              </h2>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="grid gap-5 md:grid-cols-2">
            {[1, 2, 3, 4].map((i) => <div key={i} className="glass-card h-64 animate-pulse" />)}
          </div>
        ) : (
          Object.entries(recs).map(([section, rawItems]) => {
            const items = rawItems.filter(filterMeal);
            return (
              <div key={section} className="space-y-3">
                <h3 className="flex items-center gap-2 font-display text-lg font-extrabold text-slate-900 dark:text-white">
                  <UtensilsCrossed className="h-5 w-5 text-[#1677F8]" />
                  {section}
                </h3>

                {items.length === 0 ? (
                  <p className="rounded-2xl bg-white p-4 text-xs text-slate-400">
                    No meals match the selected &ldquo;{dietFilter}&rdquo; filter for {section}.
                  </p>
                ) : (
                  <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                    {items.map((item, idx) => {
                      const shiftedIdx = (idx + rotationSeed) % items.length;
                      const meal = items[shiftedIdx];
                      return (
                        <div key={`${meal.id}-${idx}`} className="card-interactive flex flex-col justify-between overflow-hidden">
                          <img
                            src={MEAL_IMAGES[section] || MEAL_IMAGES.Lunch}
                            alt={meal.name}
                            className="h-36 w-full object-cover"
                          />
                          <div className="flex flex-1 flex-col justify-between p-5">
                            <div>
                              <div className="mb-2 flex items-center justify-between">
                                <span className="rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-extrabold text-[#1677F8]">
                                  {meal.calories} kcal
                                </span>
                                <span className="flex items-center gap-1 text-xs font-semibold text-slate-400">
                                  <Clock className="h-3.5 w-3.5" /> {meal.prep_time}
                                </span>
                              </div>
                              <h4 className="font-display text-base font-extrabold text-slate-900 dark:text-white">
                                {meal.name}
                              </h4>
                              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                                {meal.description}
                              </p>
                              <div className="mt-3 flex flex-wrap gap-1.5 text-[11px] font-bold">
                                <span className="rounded-lg bg-blue-50 px-2 py-1 text-[#1677F8]">P: {meal.protein_g}g</span>
                                <span className="rounded-lg bg-purple-50 px-2 py-1 text-purple-600">C: {meal.carbs_g}g</span>
                                <span className="rounded-lg bg-emerald-50 px-2 py-1 text-emerald-600">F: {meal.fat_g}g</span>
                              </div>
                            </div>

                            <div className="mt-4 flex gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                              <button
                                onClick={() => handleQuickLog(meal)}
                                disabled={loggingId === meal.id}
                                className="btn-primary flex-1 py-2 text-xs"
                              >
                                <Plus className="h-3.5 w-3.5" />
                                {loggingId === meal.id ? 'Adding...' : 'Add to Diary'}
                              </button>
                              <button
                                onClick={() => setRotationSeed((s) => s + 1)}
                                className="btn-secondary px-3 py-2 text-xs"
                                title="Replace Meal"
                              >
                                <RefreshCw className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </Layout>
  );
}
