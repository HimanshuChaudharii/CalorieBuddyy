import { useCallback, useEffect, useState } from 'react';
import { Apple, Award, CheckCircle2, Droplets, Dumbbell, Flame, Moon, Save } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import Layout from '../components/Layout';
import ProgressRing from '../components/ProgressRing';
import api from '../api/client';
import { useToast } from '../components/Toast';

export default function HabitsPage() {
  const { addToast } = useToast();
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [data, setData] = useState(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    water_ml: 0,
    fruit_veg_servings: 0,
    activity_minutes: 0,
    activity_type: 'Walking',
    sleep_hours: 7.5,
    sleep_quality: 'Good',
  });

  const fetchHabits = useCallback(async () => {
    try {
      const res = await api.get(`/api/habits?target_date=${selectedDate}`);
      setData(res.data);
      const t = res.data.today || {};
      setForm({
        water_ml: t.water_ml ?? 0,
        fruit_veg_servings: t.fruit_veg_servings ?? 0,
        activity_minutes: t.activity_minutes ?? 0,
        activity_type: t.activity_type || 'Walking',
        sleep_hours: t.sleep_hours ?? 0,
        sleep_quality: t.sleep_quality || 'Good',
      });
    } catch {
      addToast('Failed to load healthy habits.', 'error');
    }
  }, [selectedDate, addToast]);

  useEffect(() => {
    fetchHabits();
  }, [fetchHabits]);

  const handleWaterQuick = async (amount) => {
    try {
      await api.post('/api/habits/water', { date: selectedDate, amount_ml: amount });
      addToast(amount > 0 ? `+${amount} ml water logged!` : 'Water adjusted.');
      fetchHabits();
    } catch {
      addToast('Could not update water.', 'error');
    }
  };

  const handleSaveHabits = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put('/api/habits', {
        date: selectedDate,
        water_ml: Number(form.water_ml),
        fruit_veg_servings: Number(form.fruit_veg_servings),
        activity_minutes: Number(form.activity_minutes),
        activity_type: form.activity_type,
        sleep_hours: Number(form.sleep_hours),
        sleep_quality: form.sleep_quality,
      });
      addToast('Daily habits saved!');
      fetchHabits();
    } catch {
      addToast('Failed to save daily habits.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const goals = data?.goals || {
    water_ml: 2500,
    fruit_veg_target: 5,
    activity_minutes_target: 30,
    sleep_hours_target: 7.5,
  };

  const completionScore = Math.round(
    (Math.min(1, form.water_ml / Math.max(1, goals.water_ml)) +
      Math.min(1, form.fruit_veg_servings / Math.max(1, goals.fruit_veg_target)) +
      Math.min(1, form.activity_minutes / Math.max(1, goals.activity_minutes_target)) +
      Math.min(1, form.sleep_hours / Math.max(1, goals.sleep_hours_target))) *
      25
  );

  const streakDays = data?.streak_days || 0;

  return (
    <Layout
      title="Healthy Habits"
      subtitle="Build consistent hydration, fruit & vegetable intake, activity, and sleep routines"
    >
      <div className="space-y-6">
        {/* Top Streak, Completion & Weekly Streak Calendar */}
        <div className="glass-card flex flex-wrap items-center justify-between gap-4 p-5">
          <div className="flex flex-wrap items-center gap-3">
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="input-field w-auto"
            />
            <div className="inline-flex items-center gap-2 rounded-2xl bg-amber-50 px-3.5 py-2 text-xs font-bold text-amber-700">
              <Flame className="h-4 w-4 text-amber-500" />
              Meal Logging Streak: {streakDays} days
            </div>
          </div>

          <div className="flex items-center gap-3">
            <ProgressRing
              value={completionScore}
              max={100}
              size={64}
              strokeWidth={7}
              color="#1677F8"
              label={`${completionScore}%`}
            />
            <div>
              <p className="text-[11px] font-bold uppercase text-slate-400">Daily Habit Score</p>
              <p className="text-sm font-extrabold text-slate-900 dark:text-white">
                {completionScore >= 80 ? 'On Fire!' : 'Keep Building!'}
              </p>
            </div>
          </div>
        </div>

        {/* Weekly Streak Calendar + Motivational Achievements */}
        <div className="grid gap-5 lg:grid-cols-12">
          <div className="glass-card p-5 lg:col-span-7">
            <h3 className="mb-3 font-display text-sm font-extrabold text-slate-900 dark:text-white">
              Weekly Habit Streak Calendar
            </h3>
            <div className="grid grid-cols-7 gap-2">
              {(data?.weekly || []).map((day) => {
                const active = (day.water_ml || 0) > 0 || (day.fruit_veg_servings || 0) > 0 || (day.activity_minutes || 0) > 0;
                return (
                  <div
                    key={day.date}
                    className={`flex flex-col items-center rounded-2xl border p-2.5 text-center ${
                      active
                        ? 'border-blue-200 bg-blue-50/70 text-[#1677F8]'
                        : 'border-slate-100 bg-slate-50 text-slate-400 dark:border-slate-800 dark:bg-slate-800/40'
                    }`}
                  >
                    <span className="text-[10px] font-bold">{day.date.slice(5)}</span>
                    <CheckCircle2 className={`mt-1.5 h-5 w-5 ${active ? 'text-[#1677F8]' : 'text-slate-300'}`} />
                  </div>
                );
              })}
            </div>
          </div>

          <div className="glass-card p-5 lg:col-span-5">
            <h3 className="mb-3 flex items-center gap-2 font-display text-sm font-extrabold text-slate-900 dark:text-white">
              <Award className="h-4 w-4 text-purple-600" />
              Achievements
            </h3>
            <div className="grid grid-cols-2 gap-2.5 text-xs">
              {[
                { title: 'Hydration Hero', unlocked: form.water_ml >= goals.water_ml },
                { title: '5-a-Day Produce', unlocked: form.fruit_veg_servings >= goals.fruit_veg_target },
                { title: 'Active Mover', unlocked: form.activity_minutes >= goals.activity_minutes_target },
                { title: '3-Day Streak', unlocked: streakDays >= 3 },
              ].map((b) => (
                <div
                  key={b.title}
                  className={`flex items-center gap-2 rounded-2xl p-3 font-bold ${
                    b.unlocked
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-slate-50 text-slate-400 dark:bg-slate-800/50'
                  }`}
                >
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>{b.title}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <form onSubmit={handleSaveHabits} className="grid gap-6 md:grid-cols-2">
          {/* Water */}
          <div className="glass-card space-y-4 p-6">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-2 font-display text-base font-extrabold text-slate-900 dark:text-white">
                <Droplets className="h-5 w-5 text-[#1677F8]" />
                Water Goal
              </h3>
              <span className="text-xs font-bold text-[#1677F8]">
                {form.water_ml} / {goals.water_ml} ml
              </span>
            </div>
            <div className="h-3 overflow-hidden rounded-full bg-blue-100 dark:bg-slate-800">
              <div
                className="h-full rounded-full bg-[#1677F8] transition-all duration-500"
                style={{ width: `${Math.min(100, (form.water_ml / goals.water_ml) * 100)}%` }}
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => handleWaterQuick(250)} className="btn-secondary text-xs">+250 ml</button>
              <button type="button" onClick={() => handleWaterQuick(500)} className="btn-secondary text-xs">+500 ml</button>
              <button type="button" onClick={() => handleWaterQuick(-250)} className="btn-secondary text-xs">-250 ml</button>
            </div>
          </div>

          {/* Fruit & Vegetable Intake */}
          <div className="glass-card space-y-4 p-6">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-2 font-display text-base font-extrabold text-slate-900 dark:text-white">
                <Apple className="h-5 w-5 text-emerald-500" />
                Daily Fruit &amp; Vegetable Intake
              </h3>
              <span className="text-xs font-bold text-emerald-600">
                {form.fruit_veg_servings} / {goals.fruit_veg_target} servings
              </span>
            </div>
            <div className="h-3 overflow-hidden rounded-full bg-emerald-100 dark:bg-slate-800">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                style={{ width: `${Math.min(100, (form.fruit_veg_servings / goals.fruit_veg_target) * 100)}%` }}
              />
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setForm((p) => ({ ...p, fruit_veg_servings: Math.max(0, Number(p.fruit_veg_servings) - 1) }))}
                className="btn-secondary px-3 py-1.5"
              >
                -1
              </button>
              <input
                type="number"
                min={0}
                max={30}
                value={form.fruit_veg_servings}
                onChange={(e) => setForm({ ...form, fruit_veg_servings: e.target.value })}
                className="input-field w-24 text-center"
              />
              <button
                type="button"
                onClick={() => setForm((p) => ({ ...p, fruit_veg_servings: Number(p.fruit_veg_servings) + 1 }))}
                className="btn-secondary px-3 py-1.5"
              >
                +1 Serving
              </button>
            </div>
          </div>

          {/* Physical Activity */}
          <div className="glass-card space-y-4 p-6">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-2 font-display text-base font-extrabold text-slate-900 dark:text-white">
                <Dumbbell className="h-5 w-5 text-purple-600" />
                Physical Activity
              </h3>
              <span className="text-xs font-bold text-purple-600">
                {form.activity_minutes} / {goals.activity_minutes_target} min
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-bold">Activity Type</label>
                <select value={form.activity_type} onChange={(e) => setForm({ ...form, activity_type: e.target.value })} className="input-field">
                  <option value="Walking">Walking</option>
                  <option value="Running">Running</option>
                  <option value="Strength Training">Strength Training</option>
                  <option value="Yoga">Yoga</option>
                  <option value="Cycling">Cycling</option>
                  <option value="Sports">Sports</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold">Minutes</label>
                <input type="number" min={0} max={600} value={form.activity_minutes} onChange={(e) => setForm({ ...form, activity_minutes: e.target.value })} className="input-field" />
              </div>
            </div>
          </div>

          {/* Sleep Tracking */}
          <div className="glass-card space-y-4 p-6">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-2 font-display text-base font-extrabold text-slate-900 dark:text-white">
                <Moon className="h-5 w-5 text-indigo-500" />
                Sleep Tracking
              </h3>
              <span className="text-xs font-bold text-indigo-600">
                {form.sleep_hours} / {goals.sleep_hours_target} hrs
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-bold">Hours Slept</label>
                <input type="number" min={0} max={24} step="0.5" value={form.sleep_hours} onChange={(e) => setForm({ ...form, sleep_hours: e.target.value })} className="input-field" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold">Sleep Quality</label>
                <select value={form.sleep_quality} onChange={(e) => setForm({ ...form, sleep_quality: e.target.value })} className="input-field">
                  <option value="Poor">Poor</option>
                  <option value="Fair">Fair</option>
                  <option value="Good">Good</option>
                  <option value="Excellent">Excellent</option>
                </select>
              </div>
            </div>
          </div>

          <div className="md:col-span-2 flex justify-end">
            <button type="submit" disabled={saving} className="btn-primary px-6 py-3">
              <Save className="h-4 w-4" />
              {saving ? 'Saving...' : 'Save Today’s Habits'}
            </button>
          </div>
        </form>

        <div className="glass-card p-6">
          <h3 className="mb-4 font-display text-sm font-extrabold text-slate-900 dark:text-white">
            7-Day Hydration Trend (ml)
          </h3>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.weekly || []}>
                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} tickFormatter={(v) => v.slice(5)} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="water_ml" name="Water (ml)" fill="#1677F8" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </Layout>
  );
}
