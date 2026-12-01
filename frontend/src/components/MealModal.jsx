import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Barcode, Heart, History, Plus, Search, X } from 'lucide-react';
import api from '../api/client';
import { useToast } from './Toast';

const CATEGORIES = ['Breakfast', 'Lunch', 'Evening Snacks', 'Dinner'];

export default function MealModal({
  open,
  onClose,
  onSaved,
  initialMeal = null,
  defaultDate,
  defaultCategory = 'Lunch',
}) {
  const { addToast } = useToast();
  const [tab, setTab] = useState('search');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [recentMeals, setRecentMeals] = useState([]);
  const [favorites, setFavorites] = useState([]);
  const [barcode, setBarcode] = useState('');
  const [barcodeLoading, setBarcodeLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    food_name: '',
    category: defaultCategory,
    meal_date: defaultDate || new Date().toISOString().slice(0, 10),
    meal_time: new Date().toTimeString().slice(0, 5),
    serving_grams: 150,
    calories: 0,
    protein_g: 0,
    carbs_g: 0,
    fat_g: 0,
    fiber_g: 0,
    sugar_g: 0,
    sodium_mg: 0,
    is_favorite: false,
    notes: '',
    source: 'manual',
  });

  useEffect(() => {
    if (!open) return;
    if (initialMeal) {
      setTab('manual');
      setForm({
        food_name: initialMeal.food_name || '',
        category: initialMeal.category || defaultCategory,
        meal_date: initialMeal.meal_date || defaultDate,
        meal_time: initialMeal.meal_time || '12:00',
        serving_grams: initialMeal.serving_grams || 100,
        calories: initialMeal.calories || 0,
        protein_g: initialMeal.protein_g || 0,
        carbs_g: initialMeal.carbs_g || 0,
        fat_g: initialMeal.fat_g || 0,
        fiber_g: initialMeal.fiber_g || 0,
        sugar_g: initialMeal.sugar_g || 0,
        sodium_mg: initialMeal.sodium_mg || 0,
        is_favorite: Boolean(initialMeal.is_favorite),
        notes: initialMeal.notes || '',
        source: initialMeal.source || 'manual',
      });
    } else {
      setTab('search');
      setForm({
        food_name: '',
        category: defaultCategory,
        meal_date: defaultDate || new Date().toISOString().slice(0, 10),
        meal_time: new Date().toTimeString().slice(0, 5),
        serving_grams: 150,
        calories: 0,
        protein_g: 0,
        carbs_g: 0,
        fat_g: 0,
        fiber_g: 0,
        sugar_g: 0,
        sodium_mg: 0,
        is_favorite: false,
        notes: '',
        source: 'manual',
      });
    }
  }, [open, initialMeal, defaultDate, defaultCategory]);

  useEffect(() => {
    if (!open) return;
    api.get(`/api/food/search?q=${encodeURIComponent(searchQuery)}`).then(({ data }) => {
      setSearchResults(data.items || []);
    }).catch(() => {});
  }, [open, searchQuery]);

  useEffect(() => {
    if (!open || initialMeal) return;
    api.get('/api/meals/recent').then(({ data }) => setRecentMeals(data.recent || [])).catch(() => {});
    api.get('/api/meals/favorites').then(({ data }) => setFavorites(data.favorites || [])).catch(() => {});
  }, [open, initialMeal]);

  const applyFoodItem = (item, sourceType = 'database') => {
    setForm((prev) => ({
      ...prev,
      food_name: item.name || item.food_name,
      serving_grams: item.serving_grams || 100,
      calories: item.calories || 0,
      protein_g: item.protein_g || 0,
      carbs_g: item.carbs_g || 0,
      fat_g: item.fat_g || 0,
      fiber_g: item.fiber_g || 0,
      sugar_g: item.sugar_g || 0,
      sodium_mg: item.sodium_mg || 0,
      source: sourceType,
    }));
    setTab('manual');
  };

  const handleBarcodeLookup = async () => {
    if (!barcode.trim()) return;
    setBarcodeLoading(true);
    try {
      const { data } = await api.get(`/api/food/barcode/${encodeURIComponent(barcode.trim())}`);
      applyFoodItem(data.product, 'barcode');
      addToast(`Found: ${data.product.name}`);
    } catch (err) {
      addToast(err.response?.data?.detail || 'Barcode not found', 'error');
    } finally {
      setBarcodeLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        serving_grams: Number(form.serving_grams),
        calories: Number(form.calories),
        protein_g: Number(form.protein_g),
        carbs_g: Number(form.carbs_g),
        fat_g: Number(form.fat_g),
        fiber_g: Number(form.fiber_g),
        sugar_g: Number(form.sugar_g),
        sodium_mg: Number(form.sodium_mg),
      };
      if (initialMeal?.id) {
        await api.put(`/api/meals/${initialMeal.id}`, payload);
        addToast('Meal updated successfully.');
      } else {
        await api.post('/api/meals', payload);
        addToast('Meal added to your diary!');
      }
      onSaved?.();
      onClose();
    } catch (err) {
      addToast(err.response?.data?.detail || 'Could not save meal.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ type: 'spring', stiffness: 380, damping: 28 }}
            className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-emerald-100 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900"
          >
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 dark:border-slate-800">
          <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
            {initialMeal ? 'Edit Meal Entry' : 'Log a Meal'}
          </h3>
          <button onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800">
            <X className="h-5 w-5" />
          </button>
        </div>

        {!initialMeal && (
          <div className="flex gap-1 border-b border-slate-100 px-6 pt-3 dark:border-slate-800">
            {[
              { id: 'search', label: 'Food Database', icon: Search },
              { id: 'manual', label: 'Manual Entry', icon: Plus },
              { id: 'barcode', label: 'Barcode', icon: Barcode },
              { id: 'quick', label: 'Recent & Favorites', icon: History },
            ].map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => setTab(id)}
                className={`flex items-center gap-1.5 border-b-2 px-3 pb-2.5 text-xs font-bold transition sm:text-sm ${
                  tab === id
                    ? 'border-emerald-600 text-emerald-600'
                    : 'border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400'
                }`}
              >
                <Icon className="h-4 w-4" />
                {label}
              </button>
            ))}
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-6">
          {tab === 'search' && (
            <div className="space-y-4">
              <div className="relative">
                <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search foods (e.g., Poha, Idli, Paneer, Dal, Roti, Salad)..."
                  className="input-field pl-10"
                />
              </div>
              <div className="grid max-h-80 gap-2.5 overflow-y-auto pr-1">
                {searchResults.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => applyFoodItem(item, 'database')}
                    className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 p-3 text-left transition hover:border-emerald-300 hover:bg-emerald-50/60 dark:border-slate-800 dark:bg-slate-800/50 dark:hover:border-emerald-700"
                  >
                    <div>
                      <p className="text-sm font-bold text-slate-900 dark:text-white">{item.name}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {item.serving_label || `${item.serving_grams}g`} &middot; P: {item.protein_g}g &middot; C: {item.carbs_g}g &middot; F: {item.fat_g}g
                      </p>
                    </div>
                    <span className="rounded-lg bg-emerald-100 px-2.5 py-1 text-xs font-bold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                      {item.calories} kcal
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {tab === 'barcode' && (
            <div className="space-y-4">
              <p className="text-sm text-slate-600 dark:text-slate-300">
                Enter a packaged product barcode to fetch nutrition details via OpenFoodFacts (sample offline test codes: <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs dark:bg-slate-800">8901491101837</code> or <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs dark:bg-slate-800">8901058851298</code>).
              </p>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={barcode}
                  onChange={(e) => setBarcode(e.target.value)}
                  placeholder="Enter numeric barcode..."
                  className="input-field"
                />
                <button
                  type="button"
                  onClick={handleBarcodeLookup}
                  disabled={barcodeLoading}
                  className="btn-primary shrink-0"
                >
                  {barcodeLoading ? 'Looking up...' : 'Lookup'}
                </button>
              </div>
            </div>
          )}

          {tab === 'quick' && (
            <div className="space-y-5">
              <div>
                <h4 className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                  <Heart className="h-3.5 w-3.5 text-rose-500" /> Favorites
                </h4>
                {favorites.length === 0 ? (
                  <p className="text-sm text-slate-400">No favorite meals saved yet.</p>
                ) : (
                  <div className="grid gap-2">
                    {favorites.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => applyFoodItem(item, 'manual')}
                        className="flex items-center justify-between rounded-xl border border-slate-100 p-3 text-left hover:border-emerald-300 dark:border-slate-800"
                      >
                        <span className="text-sm font-semibold">{item.food_name}</span>
                        <span className="text-xs font-bold text-emerald-600">{item.calories} kcal</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <h4 className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                  <History className="h-3.5 w-3.5 text-emerald-500" /> Recent Meals
                </h4>
                {recentMeals.length === 0 ? (
                  <p className="text-sm text-slate-400">No recent meals logged yet.</p>
                ) : (
                  <div className="grid gap-2">
                    {recentMeals.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => applyFoodItem(item, 'manual')}
                        className="flex items-center justify-between rounded-xl border border-slate-100 p-3 text-left hover:border-emerald-300 dark:border-slate-800"
                      >
                        <span className="text-sm font-semibold">{item.food_name}</span>
                        <span className="text-xs font-bold text-emerald-600">{item.calories} kcal</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'manual' && (
            <form id="meal-form" onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-bold text-slate-600 dark:text-slate-300">
                  Food Name
                </label>
                <input
                  required
                  value={form.food_name}
                  onChange={(e) => setForm({ ...form, food_name: e.target.value })}
                  placeholder="e.g., Paneer Bhurji & 2 Rotis"
                  className="input-field"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-600 dark:text-slate-300">
                  Meal Category
                </label>
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="input-field"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-600 dark:text-slate-300">Date</label>
                  <input
                    type="date"
                    required
                    value={form.meal_date}
                    onChange={(e) => setForm({ ...form, meal_date: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-600 dark:text-slate-300">Time</label>
                  <input
                    type="time"
                    required
                    value={form.meal_time}
                    onChange={(e) => setForm({ ...form, meal_time: e.target.value })}
                    className="input-field"
                  />
                </div>
              </div>

              {[
                ['serving_grams', 'Serving (g)'],
                ['calories', 'Calories (kcal)'],
                ['protein_g', 'Protein (g)'],
                ['carbs_g', 'Carbs (g)'],
                ['fat_g', 'Fat (g)'],
                ['fiber_g', 'Fiber (g)'],
                ['sugar_g', 'Sugar (g)'],
                ['sodium_mg', 'Sodium (mg)'],
              ].map(([key, label]) => (
                <div key={key}>
                  <label className="mb-1 block text-xs font-bold text-slate-600 dark:text-slate-300">
                    {label}
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    required
                    value={form[key]}
                    onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                    className="input-field"
                  />
                </div>
              ))}

              <div className="sm:col-span-2 flex items-center gap-2">
                <input
                  id="fav-check"
                  type="checkbox"
                  checked={form.is_favorite}
                  onChange={(e) => setForm({ ...form, is_favorite: e.target.checked })}
                  className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                />
                <label htmlFor="fav-check" className="text-sm font-medium text-slate-700 dark:text-slate-300">
                  Save to Favorites
                </label>
              </div>
            </form>
          )}
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-slate-100 px-6 py-4 dark:border-slate-800">
          <button type="button" onClick={onClose} className="btn-secondary">
            Cancel
          </button>
          {tab === 'manual' && (
            <button type="submit" form="meal-form" disabled={saving} className="btn-primary">
              {saving ? 'Saving...' : initialMeal ? 'Update Meal' : 'Save Meal'}
            </button>
          )}
        </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
