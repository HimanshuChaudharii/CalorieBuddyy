import { useState } from 'react';
import { Calculator, Save, Target, User } from 'lucide-react';
import Layout from '../components/Layout';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';

export default function ProfilePage() {
  const { user, goals, updateUserState } = useAuth();
  const { addToast } = useToast();

  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    age: user?.age || 25,
    gender: user?.gender || 'Prefer not to say',
    height_cm: user?.height_cm || 170,
    weight_kg: user?.weight_kg || 68,
    activity_level: user?.activity_level || 'Moderately Active',
    daily_activity_minutes: user?.daily_activity_minutes || 30,
    dietary_preference: user?.dietary_preference || 'Vegetarian',
    health_goal: user?.health_goal || 'Maintenance',
    recalculate_targets: true,
  });

  const [goalsForm, setGoalsForm] = useState({
    calories_target: goals?.calories_target || 2000,
    protein_g: goals?.protein_g || 90,
    carbs_g: goals?.carbs_g || 220,
    fat_g: goals?.fat_g || 65,
    fiber_g: goals?.fiber_g || 30,
    sugar_limit_g: goals?.sugar_limit_g || 35,
    water_ml: goals?.water_ml || 2500,
    fruit_veg_target: goals?.fruit_veg_target || 5,
    activity_minutes_target: goals?.activity_minutes_target || 30,
    sleep_hours_target: goals?.sleep_hours_target || 7.5,
  });

  const [savingProfile, setSavingProfile] = useState(false);
  const [savingGoals, setSavingGoals] = useState(false);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const { data } = await api.put('/api/profile', {
        ...profileForm,
        age: Number(profileForm.age),
        height_cm: Number(profileForm.height_cm),
        weight_kg: Number(profileForm.weight_kg),
        daily_activity_minutes: Number(profileForm.daily_activity_minutes),
      });
      updateUserState(data.user, data.goals);
      if (data.goals) {
        setGoalsForm({
          calories_target: data.goals.calories_target,
          protein_g: data.goals.protein_g,
          carbs_g: data.goals.carbs_g,
          fat_g: data.goals.fat_g,
          fiber_g: data.goals.fiber_g,
          sugar_limit_g: data.goals.sugar_limit_g,
          water_ml: data.goals.water_ml,
          fruit_veg_target: data.goals.fruit_veg_target,
          activity_minutes_target: data.goals.activity_minutes_target,
          sleep_hours_target: data.goals.sleep_hours_target,
        });
      }
      addToast('Profile updated successfully!');
    } catch (err) {
      addToast(err.response?.data?.detail || 'Failed to update profile.', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSaveGoals = async (e) => {
    e.preventDefault();
    setSavingGoals(true);
    try {
      const { data } = await api.put('/api/profile/goals', {
        calories_target: Number(goalsForm.calories_target),
        protein_g: Number(goalsForm.protein_g),
        carbs_g: Number(goalsForm.carbs_g),
        fat_g: Number(goalsForm.fat_g),
        fiber_g: Number(goalsForm.fiber_g),
        sugar_limit_g: Number(goalsForm.sugar_limit_g),
        water_ml: Number(goalsForm.water_ml),
        fruit_veg_target: Number(goalsForm.fruit_veg_target),
        activity_minutes_target: Number(goalsForm.activity_minutes_target),
        sleep_hours_target: Number(goalsForm.sleep_hours_target),
      });
      updateUserState(null, data.goals);
      addToast('Custom nutrition goals saved!');
    } catch (err) {
      addToast(err.response?.data?.detail || 'Failed to save goals.', 'error');
    } finally {
      setSavingGoals(false);
    }
  };

  const bmi =
    profileForm.height_cm > 0
      ? (profileForm.weight_kg / Math.pow(profileForm.height_cm / 100, 2)).toFixed(1)
      : '--';

  return (
    <Layout title="My Profile" subtitle="Manage body metrics, dietary preferences & personalized targets">
      <div className="grid gap-6 lg:grid-cols-12">
        <form onSubmit={handleSaveProfile} className="glass-card space-y-5 p-6 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-extrabold text-slate-900 dark:text-white">
              <User className="h-4 w-4 text-emerald-600" />
              Personal &amp; Health Profile
            </h2>
            <span className="rounded-xl bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
              BMI: {bmi}
            </span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-bold">Full Name</label>
              <input
                required
                value={profileForm.name}
                onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold">Age</label>
              <input
                type="number"
                min={10}
                max={120}
                required
                value={profileForm.age}
                onChange={(e) => setProfileForm({ ...profileForm, age: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold">Gender</label>
              <select
                value={profileForm.gender}
                onChange={(e) => setProfileForm({ ...profileForm, gender: e.target.value })}
                className="input-field"
              >
                <option value="Prefer not to say">Prefer not to say</option>
                <option value="Female">Female</option>
                <option value="Male">Male</option>
                <option value="Non-Binary">Non-Binary</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold">Height (cm)</label>
              <input
                type="number"
                min={80}
                max={260}
                step="0.5"
                required
                value={profileForm.height_cm}
                onChange={(e) => setProfileForm({ ...profileForm, height_cm: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold">Weight (kg)</label>
              <input
                type="number"
                min={25}
                max={350}
                step="0.5"
                required
                value={profileForm.weight_kg}
                onChange={(e) => setProfileForm({ ...profileForm, weight_kg: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold">Activity Level</label>
              <select
                value={profileForm.activity_level}
                onChange={(e) => setProfileForm({ ...profileForm, activity_level: e.target.value })}
                className="input-field"
              >
                <option value="Sedentary">Sedentary</option>
                <option value="Lightly Active">Lightly Active</option>
                <option value="Moderately Active">Moderately Active</option>
                <option value="Very Active">Very Active</option>
                <option value="Extra Active">Extra Active</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold">Daily Activity (min/day)</label>
              <input
                type="number"
                min={0}
                max={480}
                value={profileForm.daily_activity_minutes}
                onChange={(e) =>
                  setProfileForm({ ...profileForm, daily_activity_minutes: e.target.value })
                }
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold">Dietary Preference</label>
              <select
                value={profileForm.dietary_preference}
                onChange={(e) => setProfileForm({ ...profileForm, dietary_preference: e.target.value })}
                className="input-field"
              >
                <option value="Vegetarian">Vegetarian</option>
                <option value="Vegan">Vegan</option>
                <option value="Non-Vegetarian">Non-Vegetarian</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold">Health Goal</label>
              <select
                value={profileForm.health_goal}
                onChange={(e) => setProfileForm({ ...profileForm, health_goal: e.target.value })}
                className="input-field"
              >
                <option value="Weight Loss">Weight Loss</option>
                <option value="Maintenance">Maintenance</option>
                <option value="Muscle Gain">Muscle Gain</option>
                <option value="Weight Gain">Weight Gain</option>
              </select>
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
            <input
              type="checkbox"
              checked={profileForm.recalculate_targets}
              onChange={(e) =>
                setProfileForm({ ...profileForm, recalculate_targets: e.target.checked })
              }
              className="h-4 w-4 rounded text-emerald-600"
            />
            <Calculator className="h-4 w-4 text-emerald-600" />
            Automatically recalculate BMR/TDEE &amp; daily nutrition targets when saving
          </label>

          <button type="submit" disabled={savingProfile} className="btn-primary">
            <Save className="h-4 w-4" />
            {savingProfile ? 'Updating...' : 'Save Profile'}
          </button>
        </form>

        <form onSubmit={handleSaveGoals} className="glass-card space-y-4 p-6 lg:col-span-5">
          <h2 className="flex items-center gap-2 text-base font-extrabold text-slate-900 dark:text-white">
            <Target className="h-4 w-4 text-emerald-600" />
            Personalized Daily Goals
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Fine-tune your daily calorie, macro, and habit targets directly.
          </p>

          <div className="grid grid-cols-2 gap-3">
            {[
              ['calories_target', 'Calories (kcal)'],
              ['protein_g', 'Protein (g)'],
              ['carbs_g', 'Carbs (g)'],
              ['fat_g', 'Fat (g)'],
              ['fiber_g', 'Fiber (g)'],
              ['sugar_limit_g', 'Sugar Limit (g)'],
              ['water_ml', 'Water Goal (ml)'],
              ['fruit_veg_target', 'Fruits & Veg (srv)'],
              ['activity_minutes_target', 'Activity (min)'],
              ['sleep_hours_target', 'Sleep Target (hrs)'],
            ].map(([key, label]) => (
              <div key={key}>
                <label className="mb-1 block text-xs font-bold">{label}</label>
                <input
                  type="number"
                  step="0.5"
                  required
                  value={goalsForm[key]}
                  onChange={(e) => setGoalsForm({ ...goalsForm, [key]: e.target.value })}
                  className="input-field"
                />
              </div>
            ))}
          </div>

          <button type="submit" disabled={savingGoals} className="btn-secondary w-full">
            <Save className="h-4 w-4" />
            {savingGoals ? 'Saving Goals...' : 'Save Custom Goals'}
          </button>
        </form>
      </div>
    </Layout>
  );
}
