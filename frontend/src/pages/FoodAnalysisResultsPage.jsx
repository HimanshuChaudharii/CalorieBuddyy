import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Database,
  Edit3,
  Info,
  Minus,
  Plus,
  Save,
  ShieldCheck,
} from 'lucide-react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip, Legend } from 'recharts';
import Layout from '../components/Layout';
import NutrientBar from '../components/NutrientBar';
import ProgressRing from '../components/ProgressRing';
import api, { getFriendlyErrorMessage, resolveMediaUrl } from '../api/client';
import { useToast } from '../components/Toast';

const CATEGORIES = ['Breakfast', 'Lunch', 'Evening Snacks', 'Dinner'];
const MACRO_COLORS = ['#1677F8', '#7c3aed', '#10b981'];

function useAnimatedNumber(target, duration = 550) {
  const [val, setVal] = useState(Number(target || 0));
  const prevRef = useRef(Number(target || 0));

  useEffect(() => {
    const from = prevRef.current;
    const to = Number(target || 0);
    if (from === to) return;
    const start = performance.now();
    let frame;
    const tick = (now) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      const next = Math.round(from + (to - from) * eased);
      setVal(next);
      if (p < 1) {
        frame = requestAnimationFrame(tick);
      } else {
        prevRef.current = to;
      }
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, duration]);

  return val;
}

const round1 = (n) => Math.round(Number(n || 0) * 10) / 10;

export default function FoodAnalysisResultsPage() {
  const { state } = useLocation();
  const navigate = useNavigate();
  const { addToast } = useToast();

  const analysis = state?.analysis;
  const previewUrl = state?.previewUrl || resolveMediaUrl(analysis?.image_url);

  const [editing, setEditing] = useState(false);
  const [autoScale, setAutoScale] = useState(true);
  const [saving, setSaving] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [goals, setGoals] = useState({
    calories_target: 2000,
    protein_g: 100,
    carbs_g: 220,
    fat_g: 65,
    fiber_g: 30,
    sugar_g: 45,
  });

  const [items, setItems] = useState(() =>
    (analysis?.detected_items || []).map((item) => ({
      ...item,
      base_grams: Number(item.estimated_grams || 100),
      base_calories: Number(item.calories || 0),
      base_protein_g: Number(item.protein_g || 0),
      base_carbs_g: Number(item.carbs_g || 0),
      base_fat_g: Number(item.fat_g || 0),
      base_fiber_g: Number(item.fiber_g || 0),
      base_sugar_g: Number(item.sugar_g || 0),
      base_sodium_mg: Number(item.sodium_mg || 0),
    }))
  );

  const [form, setForm] = useState(() => ({
    food_name: analysis?.foodName || analysis?.food_name || '',
    portion_size: analysis?.portionSize || analysis?.portion_size || `${analysis?.serving_grams || 200}g`,
    serving_grams: analysis?.serving_grams || 200,
    calories: analysis?.calories ?? 0,
    protein_g: analysis?.protein ?? analysis?.protein_g ?? 0,
    carbs_g: analysis?.carbs ?? analysis?.carbs_g ?? 0,
    fat_g: analysis?.fats ?? analysis?.fat_g ?? 0,
    fiber_g: analysis?.fiber_g ?? 0,
    sugar_g: analysis?.sugar_g ?? 0,
    sodium_mg: analysis?.sodium_mg ?? 0,
    category: 'Lunch',
    meal_date: new Date().toISOString().slice(0, 10),
    meal_time: new Date().toTimeString().slice(0, 5),
  }));

  useEffect(() => {
    api
      .get('/api/profile')
      .then(({ data }) => {
        if (data?.goals) setGoals((g) => ({ ...g, ...data.goals }));
      })
      .catch(() => {});
  }, []);

  const animatedCalories = useAnimatedNumber(form.calories);
  const animatedProtein = useAnimatedNumber(form.protein_g);
  const animatedCarbs = useAnimatedNumber(form.carbs_g);
  const animatedFat = useAnimatedNumber(form.fat_g);

  if (!analysis) {
    return (
      <Layout title="Food Analysis Results" subtitle="Scan a meal photo to view detailed nutrition estimates">
        <div className="glass-card flex flex-col items-center justify-center p-12 text-center">
          <Camera className="h-12 w-12 text-[#1677F8]" />
          <h2 className="mt-3 font-display text-lg font-extrabold">No Recent Scan Found</h2>
          <p className="mt-1 text-sm text-slate-500">Upload or capture a food photo to see AI analysis results.</p>
          <button onClick={() => navigate('/scan')} className="btn-primary mt-5">
            Scan Another Meal
          </button>
        </div>
      </Layout>
    );
  }

  const macroChartData = [
    { name: 'Protein (kcal)', value: Math.round(Number(form.protein_g || 0) * 4) },
    { name: 'Carbs (kcal)', value: Math.round(Number(form.carbs_g || 0) * 4) },
    { name: 'Fat (kcal)', value: Math.round(Number(form.fat_g || 0) * 9) },
  ];

  const handleTotalServingChange = (newGramsRaw) => {
    const newGrams = Math.max(1, Number(newGramsRaw || 0));
    const prevGrams = Math.max(1, Number(form.serving_grams || 1));
    if (!autoScale || !Number.isFinite(newGrams)) {
      setForm((f) => ({ ...f, serving_grams: newGramsRaw }));
      return;
    }
    const factor = newGrams / prevGrams;
    setForm((f) => ({
      ...f,
      serving_grams: newGramsRaw,
      calories: Math.round(Number(f.calories || 0) * factor),
      protein_g: round1(Number(f.protein_g || 0) * factor),
      carbs_g: round1(Number(f.carbs_g || 0) * factor),
      fat_g: round1(Number(f.fat_g || 0) * factor),
      fiber_g: round1(Number(f.fiber_g || 0) * factor),
      sugar_g: round1(Number(f.sugar_g || 0) * factor),
      sodium_mg: Math.round(Number(f.sodium_mg || 0) * factor),
    }));
  };

  const handleItemGramsChange = (index, nextGramsRaw) => {
    const nextGrams = Math.max(5, Number(nextGramsRaw || 0));
    const updated = items.map((item, idx) => {
      if (idx !== index) return item;
      const ratio = nextGrams / Math.max(1, item.base_grams);
      return {
        ...item,
        estimated_grams: nextGrams,
        calories: Math.round(item.base_calories * ratio),
        protein_g: round1(item.base_protein_g * ratio),
        carbs_g: round1(item.base_carbs_g * ratio),
        fat_g: round1(item.base_fat_g * ratio),
        fiber_g: round1(item.base_fiber_g * ratio),
        sugar_g: round1(item.base_sugar_g * ratio),
        sodium_mg: Math.round(item.base_sodium_mg * ratio),
      };
    });
    setItems(updated);

    // Recompute meal totals from updated items
    setForm((f) => ({
      ...f,
      serving_grams: round1(updated.reduce((acc, it) => acc + Number(it.estimated_grams || 0), 0)),
      calories: Math.round(updated.reduce((acc, it) => acc + Number(it.calories || 0), 0)),
      protein_g: round1(updated.reduce((acc, it) => acc + Number(it.protein_g || 0), 0)),
      carbs_g: round1(updated.reduce((acc, it) => acc + Number(it.carbs_g || 0), 0)),
      fat_g: round1(updated.reduce((acc, it) => acc + Number(it.fat_g || 0), 0)),
      fiber_g: round1(updated.reduce((acc, it) => acc + Number(it.fiber_g || 0), 0)),
      sugar_g: round1(updated.reduce((acc, it) => acc + Number(it.sugar_g || 0), 0)),
      sodium_mg: Math.round(updated.reduce((acc, it) => acc + Number(it.sodium_mg || 0), 0)),
    }));
  };

  const handleSave = async () => {
    if (!confirmed) {
      addToast('Please confirm the nutrition estimates before saving to your diary.', 'info');
      return;
    }
    setSaving(true);
    try {
      await api.post('/api/meals', {
        ...form,
        serving_grams: Number(form.serving_grams),
        calories: Number(form.calories),
        protein_g: Number(form.protein_g),
        carbs_g: Number(form.carbs_g),
        fat_g: Number(form.fat_g),
        fiber_g: Number(form.fiber_g),
        sugar_g: Number(form.sugar_g),
        sodium_mg: Number(form.sodium_mg),
        micronutrients: analysis.micronutrients || {},
        detected_items: items,
        image_url: analysis.image_url || '',
        source: 'ai_scan',
      });
      addToast('Meal saved to your Food Diary & dashboard updated!');
      navigate('/diary');
    } catch (err) {
      addToast(getFriendlyErrorMessage(err, 'Failed to save meal.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Layout title="Your Meal Summary" subtitle="Review the estimated nutrition, tweak portions if needed, and save to your diary.">
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="space-y-6"
      >
        {analysis.is_demo && (
          <div className="flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <span>{analysis.demo_notice}</span>
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left: Detected Food Image + Macro Distribution Chart + Sources */}
          <div className="space-y-5 lg:col-span-5">
            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.35 }}
              className="glass-card overflow-hidden p-4"
            >
              <img src={previewUrl} alt={form.food_name} className="h-72 w-full rounded-2xl object-cover" />
              <div className="mt-4 flex items-center justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-700">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      Photo Estimate &middot; {analysis.confidence} confidence
                    </span>
                  </div>
                  <h2 className="mt-2 font-display text-xl font-extrabold text-slate-900 dark:text-white">
                    {form.food_name}
                  </h2>
                  <p className="text-xs font-bold text-[#1677F8]">
                    Estimated Portion: {form.portion_size || `${form.serving_grams}g`}
                  </p>
                </div>
                <button type="button" onClick={() => setEditing((e) => !e)} className="btn-secondary shrink-0 px-3 py-2 text-xs">
                  <Edit3 className="h-3.5 w-3.5" />
                  {editing ? 'Done' : 'Edit Portion'}
                </button>
              </div>
            </motion.div>

            <div className="glass-card p-5">
              <h3 className="mb-2 font-display text-sm font-extrabold text-slate-900 dark:text-white">
                Macro Energy Split
              </h3>
              <div className="h-52">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={macroChartData} dataKey="value" nameKey="name" innerRadius={46} outerRadius={74} paddingAngle={4}>
                      {macroChartData.map((_, i) => <Cell key={i} fill={MACRO_COLORS[i]} />)}
                    </Pie>
                    <Tooltip formatter={(v) => `${v} kcal`} />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            {analysis.nutrition_sources?.length > 0 && (
              <div className="glass-card p-4">
                <p className="mb-2 flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-slate-400">
                  <Database className="h-3.5 w-3.5 text-[#1677F8]" />
                  Nutrition Sources Matched
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {analysis.nutrition_sources.map((src) => (
                    <span key={src} className="rounded-xl bg-[#F5F8FF] px-3 py-1 text-xs font-bold text-[#1677F8] dark:bg-slate-800">
                      {src}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right: Animated Calorie Ring, Animated Macro Bars, Item Cards, Edit & Save */}
          <div className="glass-card space-y-5 p-6 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#F5F8FF] p-4 dark:bg-slate-800/50">
              <div className="flex items-center gap-4">
                <ProgressRing
                  value={Number(form.calories)}
                  max={Math.max(800, Number(goals.calories_target || 2000) * 0.6)}
                  size={96}
                  strokeWidth={9}
                  color="#1677F8"
                  label={`${animatedCalories}`}
                  sublabel="kcal"
                />
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Total Estimated Energy
                  </p>
                  <p className="tabular-nums font-display text-3xl font-extrabold text-slate-900 dark:text-white">
                    {animatedCalories} kcal
                  </p>
                  <p className="text-xs text-slate-500">
                    For {form.serving_grams}g estimated portion &middot; {Math.round((Number(form.calories) / Math.max(1, goals.calories_target)) * 100)}% of daily target
                  </p>
                </div>
              </div>
            </div>

            {/* Animated Macro Summary Tiles */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { label: 'Protein', val: `${animatedProtein} g`, cls: 'bg-blue-50 text-[#1677F8]' },
                { label: 'Carbs', val: `${animatedCarbs} g`, cls: 'bg-purple-50 text-purple-600' },
                { label: 'Fat', val: `${animatedFat} g`, cls: 'bg-emerald-50 text-emerald-600' },
                { label: 'Fiber', val: `${form.fiber_g} g`, cls: 'bg-amber-50 text-amber-600' },
                { label: 'Sugar', val: `${form.sugar_g} g`, cls: 'bg-[#F5F8FF] text-slate-700' },
                { label: 'Sodium', val: `${form.sodium_mg} mg`, cls: 'bg-[#F5F8FF] text-slate-700' },
                { label: 'Serving', val: `${form.serving_grams} g`, cls: 'bg-[#F5F8FF] text-slate-700' },
                { label: 'Confidence', val: analysis.confidence, cls: 'bg-[#F5F8FF] text-slate-700 capitalize' },
              ].map((card) => (
                <motion.div
                  key={card.label}
                  whileHover={{ y: -2 }}
                  className={`rounded-2xl p-3.5 transition ${card.cls}`}
                >
                  <p className="text-[11px] font-bold uppercase opacity-75">{card.label}</p>
                  <p className="tabular-nums mt-0.5 font-display text-lg font-extrabold">{card.val}</p>
                </motion.div>
              ))}
            </div>

            {/* Animated Daily Target Progress Bars */}
            <div className="space-y-3 rounded-2xl border border-slate-100 p-4 dark:border-slate-800">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
                Macronutrient Contribution vs Daily Targets
              </h3>
              <div className="grid gap-3 sm:grid-cols-2">
                <NutrientBar label="Protein" value={Number(form.protein_g)} target={Math.round(goals.protein_g || 100)} barColor="bg-[#1677F8]" />
                <NutrientBar label="Carbohydrates" value={Number(form.carbs_g)} target={Math.round(goals.carbs_g || 220)} barColor="bg-purple-500" />
                <NutrientBar label="Healthy Fats" value={Number(form.fat_g)} target={Math.round(goals.fat_g || 65)} barColor="bg-emerald-500" />
                <NutrientBar label="Dietary Fiber" value={Number(form.fiber_g)} target={Math.round(goals.fiber_g || 30)} barColor="bg-amber-500" />
              </div>
            </div>

            <AnimatePresence>
              {editing && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden rounded-2xl border border-blue-100 bg-[#F5F8FF] p-4 dark:border-slate-700 dark:bg-slate-800/60"
                >
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-[#1677F8]">Edit Meal &amp; Portion Values</span>
                    <label className="flex cursor-pointer items-center gap-1.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                      <input
                        type="checkbox"
                        checked={autoScale}
                        onChange={(e) => setAutoScale(e.target.checked)}
                        className="h-3.5 w-3.5 rounded text-[#1677F8]"
                      />
                      Auto-scale nutrients when serving grams change
                    </label>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <div className="sm:col-span-3">
                      <label className="mb-1 block text-xs font-bold">Food Name</label>
                      <input value={form.food_name} onChange={(e) => setForm({ ...form, food_name: e.target.value })} className="input-field" />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-bold">Serving (g)</label>
                      <input
                        type="number"
                        step="1"
                        min="1"
                        value={form.serving_grams}
                        onChange={(e) => handleTotalServingChange(e.target.value)}
                        className="input-field py-1.5 text-xs"
                      />
                    </div>
                    {[
                      ['calories', 'Calories'],
                      ['protein_g', 'Protein (g)'],
                      ['carbs_g', 'Carbs (g)'],
                      ['fat_g', 'Fat (g)'],
                      ['fiber_g', 'Fiber (g)'],
                      ['sugar_g', 'Sugar (g)'],
                      ['sodium_mg', 'Sodium (mg)'],
                    ].map(([k, lbl]) => (
                      <div key={k}>
                        <label className="mb-1 block text-[11px] font-bold">{lbl}</label>
                        <input
                          type="number"
                          step="0.1"
                          value={form[k]}
                          onChange={(e) => setForm({ ...form, [k]: e.target.value })}
                          className="input-field py-1.5 text-xs"
                        />
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Individual Food Item Cards with Live Portion Adjustment */}
            {items.length > 0 && (
              <div className="rounded-2xl border border-slate-100 p-4 dark:border-slate-800">
                <h3 className="mb-3 text-xs font-extrabold uppercase tracking-wider text-slate-400">
                  Individual Detected Food Items (Adjust Portion Grams)
                </h3>
                <div className="space-y-2.5 text-xs">
                  {items.map((item, idx) => (
                    <motion.div
                      key={item.segment_id || idx}
                      layout
                      whileHover={{ y: -1 }}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#F5F8FF] p-3.5 transition dark:bg-slate-800/60"
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-slate-800 dark:text-slate-100">
                            {item.name}
                          </span>
                          {item.dish_category && (
                            <span className="rounded-md bg-blue-100/80 px-2 py-0.5 text-[10px] font-bold text-[#1677F8] dark:bg-blue-950/60">
                              {item.dish_category}
                            </span>
                          )}
                          {item.db_match && (
                            <span className="rounded-md bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                              {item.db_source || 'DB'}: {item.db_match}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-500">
                          {item.calories} kcal &middot; P:{item.protein_g}g C:{item.carbs_g}g F:{item.fat_g}g
                          {item.portion_label ? ` · ${item.portion_label}` : ''}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 rounded-xl bg-white p-1 shadow-xs dark:bg-slate-900">
                        <button
                          type="button"
                          onClick={() => handleItemGramsChange(idx, Math.max(10, Number(item.estimated_grams) - 20))}
                          className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 hover:text-[#1677F8] dark:hover:bg-slate-800"
                          aria-label="Decrease portion"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="tabular-nums min-w-[46px] text-center font-extrabold text-[#1677F8]">
                          {item.estimated_grams}g
                        </span>
                        <button
                          type="button"
                          onClick={() => handleItemGramsChange(idx, Number(item.estimated_grams) + 20)}
                          className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 hover:text-[#1677F8] dark:hover:bg-slate-800"
                          aria-label="Increase portion"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-bold">Meal Slot</label>
                <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="input-field">
                  {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold">Date</label>
                <input type="date" value={form.meal_date} onChange={(e) => setForm({ ...form, meal_date: e.target.value })} className="input-field" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold">Time</label>
                <input type="time" value={form.meal_time} onChange={(e) => setForm({ ...form, meal_time: e.target.value })} className="input-field" />
              </div>
            </div>

            <div className="flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50/80 p-3.5 text-xs text-amber-900">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <label className="flex cursor-pointer items-start gap-2 font-semibold">
                <input
                  type="checkbox"
                  checked={confirmed}
                  onChange={(e) => setConfirmed(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded text-[#1677F8]"
                />
                <span>
                  {analysis.uncertainty_note || 'Nutrition values and portion sizes are AI estimates.'} I confirm these details before saving.
                </span>
              </label>
            </div>

            <div className="flex flex-wrap gap-3">
              <button type="button" onClick={() => setEditing((e) => !e)} className="btn-secondary">
                <Edit3 className="h-4 w-4" /> Edit Food
              </button>
              <button type="button" onClick={handleSave} disabled={saving} className="btn-primary flex-1">
                <Save className="h-4 w-4" />
                {saving ? 'Saving...' : 'Save to Diary'}
              </button>
              <button type="button" onClick={() => navigate('/scan')} className="btn-secondary">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" /> Scan Another Meal
              </button>
            </div>
          </div>
        </div>
      </motion.div>
    </Layout>
  );
}
