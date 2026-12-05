import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Droplets,
  Flame,
  Plus,
  Shuffle,
  Sparkles,
  Target,
  Trophy,
  Utensils,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import Layout from '../components/Layout';
import ProgressRing from '../components/ProgressRing';
import TiltCard from '../components/TiltCard';
import MealModal from '../components/MealModal';
import { FEATURED_MEALS } from '../data/featuredMeals';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';

function CountUp({ value, decimals = 0, duration = 650 }) {
  const [display, setDisplay] = useState(0);
  useEffect(() => {
    const target = Number(value || 0);
    const start = performance.now();
    let frame;
    const tick = (now) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      const next = target * eased;
      setDisplay(decimals > 0 ? Number(next.toFixed(decimals)) : Math.round(next));
      if (p < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value, decimals, duration]);
  return <>{display}</>;
}

function getTimeGreeting(date = new Date()) {
  const hour = date.getHours();
  if (hour >= 5 && hour < 12) return 'Good Morning';
  if (hour >= 12 && hour < 17) return 'Good Afternoon';
  if (hour >= 17 && hour < 21) return 'Good Evening';
  return 'Good Night';
}

const CATEGORY_THUMBS = {
  Breakfast: 'https://images.unsplash.com/photo-1517673132405-a56a62b18caf?auto=format&fit=crop&w=300&q=70',
  Lunch: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=300&q=70',
  'Evening Snacks': 'https://images.unsplash.com/photo-1568702846914-96b305d2aaeb?auto=format&fit=crop&w=300&q=70',
  Dinner: 'https://images.unsplash.com/photo-1585937421612-70a008356fbe?auto=format&fit=crop&w=300&q=70',
};

const REC_THUMBS = [
  'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=200&q=70',
  'https://images.unsplash.com/photo-1540189549336-e6e99c3679fe?auto=format&fit=crop&w=200&q=70',
  'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=200&q=70',
];

export default function DashboardPage() {
  const { user } = useAuth();
  const { addToast } = useToast();
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [data, setData] = useState(null);
  const [weeklyReport, setWeeklyReport] = useState(null);
  const [recs, setRecs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [mealModalOpen, setMealModalOpen] = useState(false);
  const [featuredIdx, setFeaturedIdx] = useState(() =>
    Math.floor(Math.random() * FEATURED_MEALS.length)
  );
  const featuredMeal = FEATURED_MEALS[featuredIdx];

  const shuffleFeaturedMeal = () => {
    setFeaturedIdx((prev) => {
      if (FEATURED_MEALS.length <= 1) return 0;
      let next = Math.floor(Math.random() * FEATURED_MEALS.length);
      if (next === prev) next = (prev + 1) % FEATURED_MEALS.length;
      return next;
    });
  };

  const handleLogFeaturedMeal = async () => {
    try {
      await api.post('/api/meals', {
        food_name: featuredMeal.title,
        category: featuredMeal.category || 'Lunch',
        meal_date: selectedDate,
        meal_time: new Date().toTimeString().slice(0, 5),
        serving_grams: featuredMeal.serving_grams || 250,
        calories: featuredMeal.calories,
        protein_g: featuredMeal.protein,
        carbs_g: featuredMeal.carbs,
        fat_g: featuredMeal.fats,
        fiber_g: featuredMeal.fiber || 4,
        sugar_g: 3,
        sodium_mg: 320,
        image_url: featuredMeal.imageUrl,
        source: 'recommendation',
      });
      addToast(`Logged "${featuredMeal.title}" (${featuredMeal.calories} kcal) to your diary!`);
      fetchDashboard();
    } catch {
      addToast('Could not log featured meal.', 'error');
    }
  };

  const fetchDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const [dashRes, repRes, recRes] = await Promise.all([
        api.get(`/api/analytics/dashboard?target_date=${selectedDate}`),
        api.get('/api/analytics/reports?days=7'),
        api.get('/api/recommendations'),
      ]);
      setData(dashRes.data);
      setWeeklyReport(repRes.data);
      const allRecs = Object.values(recRes.data?.recommendations || {}).flat();
      setRecs(allRecs.slice(0, 3));
    } catch {
      addToast('Failed to load dashboard.', 'error');
    } finally {
      setLoading(false);
    }
  }, [selectedDate, addToast]);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  const handleQuickWater = async (amount) => {
    try {
      await api.post('/api/habits/water', { date: selectedDate, amount_ml: amount });
      addToast(`+${amount} ml water logged!`);
      fetchDashboard();
    } catch {
      addToast('Could not log water.', 'error');
    }
  };

  const handleQuickAddRec = async (item) => {
    try {
      await api.post('/api/meals', {
        food_name: item.name,
        category: item.meal_type === 'Healthy Snacks' ? 'Evening Snacks' : item.meal_type,
        meal_date: selectedDate,
        meal_time: new Date().toTimeString().slice(0, 5),
        serving_grams: item.serving_grams || 200,
        calories: item.calories,
        protein_g: item.protein_g,
        carbs_g: item.carbs_g,
        fat_g: item.fat_g,
        fiber_g: item.fiber_g || 3,
        sugar_g: item.sugar_g || 2,
        sodium_mg: 300,
        source: 'recommendation',
      });
      addToast(`Added "${item.name}" to today's meals!`);
      fetchDashboard();
    } catch {
      addToast('Could not add meal.', 'error');
    }
  };

  const goals = data?.goals || {};
  const consumed = data?.consumed || {};
  const meals = data?.meals || [];

  const calTarget = Math.round(goals.calories_target || 2000);
  const calConsumed = Math.round(consumed.calories || 0);
  const calRem = Math.max(0, calTarget - calConsumed);

  const protTarget = Math.round(goals.protein_g || 100);
  const protConsumed = Math.round(consumed.protein_g || 0);
  const protRem = Math.max(0, protTarget - protConsumed);

  const carbTarget = Math.round(goals.carbs_g || 200);
  const carbConsumed = Math.round(consumed.carbs_g || 0);
  const carbRem = Math.max(0, carbTarget - carbConsumed);

  const fatTarget = Math.round(goals.fat_g || 65);
  const fatConsumed = Math.round(consumed.fat_g || 0);
  const fatRem = Math.max(0, fatTarget - fatConsumed);

  const waterMl = data?.habit?.water_ml || 0;
  const waterTarget = goals.water_ml || 2500;

  const goalCompletionPct = Math.round(
    (Math.min(1, calConsumed / Math.max(1, calTarget)) * 0.4 +
      Math.min(1, protConsumed / Math.max(1, protTarget)) * 0.3 +
      Math.min(1, waterMl / Math.max(1, waterTarget)) * 0.3) *
      100
  );

  const formattedDate = new Date(`${selectedDate}T12:00:00`).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <Layout>
      <div className="space-y-6">
        {/* Top Greeting + Motivational Health Banner (Master Reference Row) */}
        <div className="grid items-center gap-5 lg:grid-cols-12">
          <div className="flex flex-wrap items-center justify-between gap-4 lg:col-span-7">
            <div>
              <h1 className="font-display text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
                {getTimeGreeting()}, {user?.name?.split(' ')[0] || 'Friend'}
              </h1>
              <p className="mt-1 text-sm font-medium text-slate-500 dark:text-slate-400">
                Here&apos;s how your meals and goals are shaping up today.
              </p>
            </div>
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-2xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 shadow-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
              <Calendar className="h-4 w-4 text-[#1677F8]" />
              <span>{formattedDate}</span>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="sr-only"
              />
            </label>
          </div>

          <Link
            to="/assistant"
            className="card-interactive flex items-center justify-between gap-4 overflow-hidden bg-[#1C1E22] p-4 lg:col-span-5"
          >
            <div className="flex items-center gap-3.5">
              <div className="relative shrink-0">
                <img
                  src="https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?auto=format&fit=crop&w=200&q=80"
                  alt="Coach CalorieBuddy AI"
                  className="h-12 w-12 rounded-2xl border border-[#2A2D34] object-cover"
                />
                <span className="absolute -bottom-1 -right-1 h-3.5 w-3.5 rounded-full border-2 border-[#1C1E22] bg-[#FF6B2C]" />
              </div>
              <div className="min-w-0">
                <p className="font-display text-sm font-extrabold text-slate-900 dark:text-white">
                  Coach CalorieBuddy AI
                </p>
                <p className="truncate text-xs text-slate-500 dark:text-[#8E929B]">
                  {data?.streak_days || 0}d streak &middot; Ask for meal &amp; macro coaching
                </p>
              </div>
            </div>
            <span className="shrink-0 rounded-full bg-[#FF6B2C] px-3.5 py-1.5 text-xs font-extrabold text-white shadow-[0_6px_18px_rgba(255,107,44,0.45)]">
              Ask AI
            </span>
          </Link>
        </div>

        {/* Hero Athlete Banner + 7-Day Strip + Featured Meal Card */}
        <div className="grid gap-5 lg:grid-cols-12">
          {/* Left 8 cols: Moody Athlete Hero Calories Card + Date Strip */}
          <div className="space-y-5 lg:col-span-8">
            <TiltCard className="relative flex flex-wrap items-center justify-between gap-4 overflow-hidden rounded-[24px] border border-[#2A2D34] bg-[#121315] p-6 text-white shadow-[0_24px_54px_-12px_rgba(0,0,0,0.85)]">
              {/* Moody Athlete Portrait Backdrop with Smooth #121315 Gradient Fade */}
              <img
                src="https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=1200&q=80"
                alt="Athlete training"
                className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-35 mix-blend-luminosity"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#121315] via-[#121315]/80 to-[#121315]/40"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#121315] via-[#121315]/85 to-transparent"
              />

              <div className="relative z-10 space-y-2.5">
                <span className="inline-block rounded-full bg-[#FF6B2C] px-3 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-white shadow-[0_4px_14px_rgba(255,107,44,0.45)]">
                  Stay Strong
                </span>
                <div className="flex items-baseline gap-2">
                  <span className="tabular-nums font-display text-4xl font-extrabold tracking-tight text-white">
                    <CountUp value={calConsumed} /> kcal
                  </span>
                  <span className="text-sm font-bold text-[#8E929B]">/ {calTarget} kcal</span>
                </div>
                <p className="text-xs font-semibold text-[#8E929B]">
                  {calRem} kcal remaining &middot; {data?.streak_days || 0} day streak
                </p>
                <div className="flex flex-wrap gap-2.5 pt-1">
                  <Link
                    to="/nutrition-tracker"
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#2A2D34] bg-[#1C1E22]/90 px-4 py-1.5 text-xs font-extrabold text-white transition hover:border-[#FF6B2C]/50 hover:bg-[#25282E] active:scale-95"
                  >
                    View More
                  </Link>
                  <Link
                    to="/scan"
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#FF6B2C] px-4 py-1.5 text-xs font-extrabold text-white shadow-[0_8px_20px_rgba(255,107,44,0.45)] transition hover:bg-[#FF5812] active:scale-95"
                  >
                    Scan Food <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
              <div className="relative z-10">
                <ProgressRing
                  value={calConsumed}
                  max={calTarget}
                  size={114}
                  strokeWidth={11}
                  color="#FF6B2C"
                  trackColor="rgba(255,255,255,0.10)"
                  label={`${Math.min(100, Math.round((calConsumed / Math.max(1, calTarget)) * 100))}%`}
                />
              </div>
            </TiltCard>

            {/* 7-Day Date Strip with Electric Royal Blue Active Pill */}
            <div className="glass-card flex items-center justify-between gap-2 overflow-x-auto px-4 py-3">
              {Array.from({ length: 7 }, (_, i) => {
                const base = new Date(`${selectedDate}T12:00:00`);
                const d = new Date(base);
                d.setDate(base.getDate() - 3 + i);
                const iso = d.toISOString().slice(0, 10);
                const active = iso === selectedDate;
                return (
                  <button
                    key={iso}
                    onClick={() => setSelectedDate(iso)}
                    className={`flex min-w-[48px] flex-col items-center rounded-full px-3 py-2 text-xs font-bold transition active:scale-95 ${
                      active
                        ? 'bg-[#FF6B2C] text-white shadow-md shadow-[#FF6B2C]/35'
                        : 'text-[#8E929B] hover:bg-white/[0.06] hover:text-white'
                    }`}
                  >
                    <span className="text-[10px] uppercase opacity-75">
                      {d.toLocaleDateString('en-US', { weekday: 'short' })}
                    </span>
                    <span className="mt-0.5 text-sm font-extrabold">{d.getDate()}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right 4 cols: Dynamic Randomized Featured Meal Card */}
          <TiltCard className="glass-card flex flex-col justify-between overflow-hidden lg:col-span-4">
            <div className="relative">
              <img
                src={featuredMeal.imageUrl}
                alt={featuredMeal.title}
                onError={(e) => {
                  e.currentTarget.src =
                    'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80';
                }}
                className="h-44 w-full object-cover transition-all duration-300"
              />
              <button
                type="button"
                onClick={shuffleFeaturedMeal}
                title="Shuffle featured meal"
                aria-label="Shuffle featured meal"
                className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full border border-white/25 bg-slate-900/65 text-white backdrop-blur-md transition hover:scale-105 hover:bg-[#3B66F5] active:scale-95"
              >
                <Shuffle className="h-3.5 w-3.5" />
              </button>
              <span className="absolute bottom-2.5 left-3 rounded-full bg-slate-900/70 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white backdrop-blur-md">
                {featuredMeal.category}
              </span>
            </div>
            <div className="space-y-3 p-5">
              <div>
                <h3 className="font-display text-base font-extrabold text-slate-900 dark:text-white">
                  {featuredMeal.title}
                </h3>
                <p className="mt-0.5 line-clamp-2 text-xs text-slate-500 dark:text-[#8E92A0]">
                  {featuredMeal.description}
                </p>
              </div>
              <div className="grid grid-cols-4 gap-1.5 text-center text-[11px] font-extrabold">
                <div className="rounded-xl bg-slate-100 py-2 text-slate-700 dark:bg-[#242630] dark:text-slate-200">
                  {featuredMeal.calories} kcal
                </div>
                <div className="rounded-xl bg-[#FF6B2C] py-2 text-white">
                  {featuredMeal.protein}g P
                </div>
                <div className="rounded-xl bg-slate-100 py-2 text-slate-700 dark:bg-[#242630] dark:text-slate-200">
                  {featuredMeal.carbs}g C
                </div>
                <div className="rounded-xl bg-slate-100 py-2 text-slate-700 dark:bg-[#242630] dark:text-slate-200">
                  {featuredMeal.fats}g F
                </div>
              </div>
              <button
                onClick={handleLogFeaturedMeal}
                className="btn-primary w-full py-2.5 text-xs"
              >
                Log Featured Meal
              </button>
            </div>
          </TiltCard>
        </div>

        {/* 4 Metric KPI Cards with Circular Progress Rings */}
        {loading && !data ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="glass-card h-32 animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[
              {
                title: 'Calories Consumed',
                val: calConsumed,
                target: calTarget,
                unit: 'kcal',
                rem: `${calRem} kcal remaining`,
                color: '#FF6B2C',
                bg: 'bg-[#FF6B2C]/15 text-[#FF6B2C]',
                icon: Flame,
              },
              {
                title: 'Protein',
                val: protConsumed,
                target: protTarget,
                unit: 'g',
                rem: `${protRem}g remaining`,
                color: '#3B82F6',
                bg: 'bg-[#3B82F6]/15 text-[#3B82F6]',
                icon: Utensils,
              },
              {
                title: 'Carbs',
                val: carbConsumed,
                target: carbTarget,
                unit: 'g',
                rem: `${carbRem}g remaining`,
                color: '#FF6B2C',
                bg: 'bg-[#FF6B2C]/15 text-[#FF6B2C]',
                icon: Sparkles,
              },
              {
                title: 'Fats',
                val: fatConsumed,
                target: fatTarget,
                unit: 'g',
                rem: `${fatRem}g remaining`,
                color: '#3B82F6',
                bg: 'bg-[#3B82F6]/15 text-[#3B82F6]',
                icon: Droplets,
              },
            ].map((kpi, idx) => {
              const Icon = kpi.icon;
              const pct = kpi.target > 0 ? Math.min(100, Math.round((kpi.val / kpi.target) * 100)) : 0;
              return (
                <motion.div
                  key={kpi.title}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.32, delay: idx * 0.06, ease: [0.22, 1, 0.36, 1] }}
                  className="card-interactive flex items-center justify-between gap-3 p-5"
                >
                  <div className="flex items-start gap-3">
                    <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${kpi.bg}`}>
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-500 dark:text-slate-400">{kpi.title}</p>
                      <p className="tabular-nums font-display mt-0.5 text-xl font-extrabold text-slate-900 dark:text-white">
                        <CountUp value={kpi.val} /> <span className="text-xs font-semibold text-slate-400">/ {kpi.target}{kpi.unit}</span>
                      </p>
                      <p className="mt-1 text-[11px] font-bold text-slate-400">{kpi.rem}</p>
                    </div>
                  </div>
                  <ProgressRing
                    value={kpi.val}
                    max={kpi.target}
                    size={68}
                    strokeWidth={7}
                    color={kpi.color}
                    label={`${pct}%`}
                  />
                </motion.div>
              );
            })}
          </div>
        )}

        {/* Middle Row: Weekly Chart + Water Intake + AI Meal Recommendations */}
        <div className="grid gap-5 lg:grid-cols-12">
          {/* Weekly Nutrition Chart */}
          <div className="glass-card p-5 lg:col-span-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-display text-base font-extrabold text-slate-900 dark:text-white">
                Your Nutrition This Week
              </h2>
              <Link to="/analytics" className="text-xs font-bold text-[#1677F8] hover:underline">
                Details &rarr;
              </Link>
            </div>
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={weeklyReport?.daily_series || []}>
                  <defs>
                    <linearGradient id="calOrangeArea" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#FF6B2C" stopOpacity={0.45} />
                      <stop offset="95%" stopColor="#FF6B2C" stopOpacity={0.02} />
                    </linearGradient>
                    <linearGradient id="protBlueArea" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#3B82F6" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#2A2D34" strokeOpacity={0.7} />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#8E929B' }} tickFormatter={(v) => v.slice(5)} />
                  <YAxis tick={{ fontSize: 11, fill: '#8E929B' }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#1C1E22',
                      borderColor: '#2A2D34',
                      borderRadius: '14px',
                      color: '#FFFFFF',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                  <Area type="monotone" dataKey="calories" name="Calories" stroke="#FF6B2C" strokeWidth={2.5} fill="url(#calOrangeArea)" />
                  <Area type="monotone" dataKey="protein_g" name="Protein (g)" stroke="#3B82F6" strokeWidth={2} fill="url(#protBlueArea)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Water Intake Widget */}
          <div className="glass-card flex flex-col justify-between p-5 lg:col-span-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-extrabold text-slate-900 dark:text-white">
                Water Intake
              </h2>
              <Link to="/water-tracker" className="text-xs font-bold text-[#1677F8] hover:underline">
                Today &rarr;
              </Link>
            </div>

            <div className="my-3 flex flex-col items-center">
              <ProgressRing
                value={waterMl}
                max={waterTarget}
                size={128}
                strokeWidth={12}
                color="#3B82F6"
                trackColor="rgba(59,130,246,0.14)"
                label={`${(waterMl / 1000).toFixed(1)}L`}
                sublabel={`of ${(waterTarget / 1000).toFixed(1)}L`}
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button onClick={() => handleQuickWater(250)} className="btn-primary py-2 text-xs">
                <Plus className="h-3.5 w-3.5" /> Add Water
              </button>
              <button onClick={() => handleQuickWater(500)} className="btn-secondary py-2 text-xs">
                +500 ml
              </button>
            </div>
          </div>

          {/* AI Meal Recommendations */}
          <div className="glass-card flex flex-col justify-between p-5 lg:col-span-4">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="flex items-center gap-1.5 font-display text-base font-extrabold text-slate-900 dark:text-white">
                <Sparkles className="h-4 w-4 text-purple-600" />
                Meal Ideas for You
              </h2>
              <Link to="/assistant" className="text-xs font-bold text-[#1677F8] hover:underline">
                Ask NutriBot &rarr;
              </Link>
            </div>

            <div className="space-y-2.5">
              {recs.map((item, idx) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 rounded-2xl bg-[#F5F8FF] p-2.5 dark:bg-slate-800/60"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <img
                      src={REC_THUMBS[idx % REC_THUMBS.length]}
                      alt={item.name}
                      className="h-11 w-11 shrink-0 rounded-xl object-cover"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-extrabold text-slate-900 dark:text-white">
                        {item.name}
                      </p>
                      <p className="text-[11px] font-semibold text-slate-500">
                        {item.calories} kcal &middot; {item.protein_g}g P
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => handleQuickAddRec(item)}
                    className="shrink-0 rounded-full bg-white px-3 py-1.5 text-xs font-bold text-[#3B66F5] shadow-xs transition hover:bg-[#3B66F5] hover:text-white active:scale-95 dark:bg-[#3B66F5] dark:text-white dark:hover:bg-[#2F58E0]"
                  >
                    Add
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom Row: Today's Meals (Thumbnails) + Goal Completion + Coach Banner */}
        <div className="grid gap-5 lg:grid-cols-12">
          {/* Today's Meals */}
          <div className="glass-card p-5 lg:col-span-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-base font-extrabold text-slate-900 dark:text-white">
                Today&apos;s Meals
              </h2>
              <div className="flex items-center gap-3">
                <button onClick={() => setMealModalOpen(true)} className="text-xs font-bold text-[#1677F8] hover:underline">
                  + Add Meal
                </button>
                <Link to="/diary" className="text-xs font-bold text-slate-500 hover:text-[#1677F8]">
                  View All &rarr;
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {['Breakfast', 'Lunch', 'Evening Snacks', 'Dinner'].map((cat) => {
                const catMeals = meals.filter((m) => m.category === cat);
                const catCal = Math.round(catMeals.reduce((s, m) => s + Number(m.calories || 0), 0));
                return (
                  <Link
                    key={cat}
                    to="/diary"
                    className="group rounded-2xl border border-slate-100 bg-[#F5F8FF]/70 p-2.5 transition hover:border-blue-200 hover:bg-white dark:border-slate-800 dark:bg-slate-800/40"
                  >
                    <img
                      src={CATEGORY_THUMBS[cat]}
                      alt={cat}
                      className="h-20 w-full rounded-xl object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                    <div className="mt-2 flex items-center justify-between">
                      <div className="min-w-0">
                        <p className="truncate text-xs font-extrabold text-slate-900 dark:text-white">
                          {cat === 'Evening Snacks' ? 'Snacks' : cat}
                        </p>
                        <p className="tabular-nums text-[11px] font-bold text-slate-500">
                          {catCal} kcal
                        </p>
                      </div>
                      <CheckCircle2
                        className={`h-4 w-4 shrink-0 ${
                          catMeals.length > 0 ? 'text-emerald-500' : 'text-slate-300'
                        }`}
                      />
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>

          {/* Daily Goal Completion */}
          <div className="glass-card flex items-center justify-between gap-4 p-5 lg:col-span-4">
            <ProgressRing
              value={goalCompletionPct}
              max={100}
              size={112}
              strokeWidth={11}
              color="#10b981"
              label={`${goalCompletionPct}%`}
              sublabel="Complete"
            />
            <div className="flex-1 space-y-2">
              <h2 className="flex items-center gap-1.5 font-display text-base font-extrabold text-slate-900 dark:text-white">
                <Target className="h-4 w-4 text-[#1677F8]" />
                Your Goal Completion
              </h2>
              <div className="space-y-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
                {[
                  { label: 'Calories', done: calConsumed > 0 },
                  { label: 'Protein', done: protConsumed >= protTarget * 0.6 },
                  { label: 'Carbs', done: carbConsumed > 0 },
                  { label: 'Water', done: waterMl >= waterTarget * 0.5 },
                ].map((row) => (
                  <div key={row.label} className="flex items-center justify-between">
                    <span>{row.label}</span>
                    <CheckCircle2
                      className={`h-4 w-4 ${row.done ? 'text-emerald-500' : 'text-slate-300'}`}
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Track. Plan. Achieve. Gradient Card */}
          <div className="relative flex flex-col justify-between overflow-hidden rounded-[20px] bg-gradient-to-br from-[#FF6B2C] via-[#FF5812] to-[#D9480F] p-5 text-white shadow-lg shadow-[#FF6B2C]/25 lg:col-span-3">
            <div>
              <h3 className="font-display text-lg font-extrabold leading-snug">
                Track. Plan. Achieve.
              </h3>
              <p className="mt-1 text-xs text-orange-100">
                Let NutriBot help you build healthier habits together!
              </p>
            </div>
            <Link
              to="/assistant"
              className="mt-4 inline-flex w-fit items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-extrabold text-[#FF6B2C] shadow-sm transition hover:-translate-y-0.5 hover:bg-orange-50"
            >
              Ask NutriBot <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </div>

      <MealModal
        open={mealModalOpen}
        onClose={() => setMealModalOpen(false)}
        onSaved={fetchDashboard}
        defaultDate={selectedDate}
      />
    </Layout>
  );
}
