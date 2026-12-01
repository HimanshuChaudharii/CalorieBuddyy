import { useCallback, useEffect, useState } from 'react';
import { Calendar, Droplets, Minus, Plus } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import Layout from '../components/Layout';
import ProgressRing from '../components/ProgressRing';
import api from '../api/client';
import { useToast } from '../components/Toast';

export default function WaterTrackerPage() {
  const { addToast } = useToast();
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [data, setData] = useState(null);

  const fetchWater = useCallback(async () => {
    try {
      const res = await api.get(`/api/habits?target_date=${selectedDate}`);
      setData(res.data);
    } catch {
      addToast('Failed to load water tracker.', 'error');
    }
  }, [selectedDate, addToast]);

  useEffect(() => {
    fetchWater();
  }, [fetchWater]);

  const adjustWater = async (amount) => {
    try {
      await api.post('/api/habits/water', { date: selectedDate, amount_ml: amount });
      addToast(amount > 0 ? `+${amount} ml water logged!` : 'Water intake updated.');
      fetchWater();
    } catch {
      addToast('Could not update water intake.', 'error');
    }
  };

  const currentMl = data?.today?.water_ml || 0;
  const targetMl = data?.goals?.water_ml || 2500;
  const remainingMl = Math.max(0, targetMl - currentMl);

  return (
    <Layout title="Water Tracker" subtitle="Stay hydrated and track your daily water intake goal">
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
          <span className="rounded-2xl bg-blue-50 px-4 py-2 text-xs font-extrabold text-blue-700 dark:bg-blue-950/50 dark:text-blue-300">
            Daily Target: {targetMl} ml
          </span>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          <div className="glass-card flex flex-col items-center justify-center gap-5 p-8 text-center lg:col-span-5">
            <ProgressRing
              value={currentMl}
              max={targetMl}
              size={190}
              strokeWidth={16}
              color="#2563eb"
              trackColor="rgba(37,99,235,0.12)"
              label={`${currentMl} ml`}
              sublabel={remainingMl > 0 ? `${remainingMl} ml left` : 'Goal reached!'}
            />

            <div className="flex flex-wrap justify-center gap-2.5">
              <button onClick={() => adjustWater(250)} className="btn-primary text-xs">
                <Plus className="h-4 w-4" /> 250 ml Glass
              </button>
              <button onClick={() => adjustWater(500)} className="btn-secondary text-xs">
                <Droplets className="h-4 w-4 text-blue-600" /> +500 ml Bottle
              </button>
              <button onClick={() => adjustWater(-250)} className="btn-secondary text-xs">
                <Minus className="h-4 w-4" /> 250 ml
              </button>
            </div>
          </div>

          <div className="glass-card p-6 lg:col-span-7">
            <h2 className="mb-4 font-display text-base font-extrabold text-slate-900 dark:text-white">
              7-Day Hydration History (ml)
            </h2>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data?.weekly || []}>
                  <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} tickFormatter={(v) => v.slice(5)} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="water_ml" name="Water (ml)" fill="#2563eb" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
