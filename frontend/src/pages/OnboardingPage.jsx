import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  Check,
  CheckCircle2,
  Dumbbell,
  Flame,
  HeartPulse,
  Info,
  Scale,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';

const STEPS = [
  'Personal Info',
  'Body Metrics',
  'Fitness Goals',
  'Activity Level',
  'Dietary Needs',
  'Health Preferences',
  'Review & Verify',
];

const FITNESS_GOALS = [
  { id: 'Lose Weight', desc: 'Sustainable calorie deficit for fat loss', icon: Flame },
  { id: 'Gain Weight', desc: 'Healthy surplus for steady weight gain', icon: TrendingUp },
  { id: 'Maintain Weight', desc: 'Balanced energy to stay at your current weight', icon: Scale },
  { id: 'Build Muscle', desc: 'High-protein plan to support strength & lean mass', icon: Dumbbell },
  { id: 'Improve Overall Health', desc: 'Micronutrient-rich habits & balanced macros', icon: HeartPulse },
];

const ACTIVITY_LEVELS = [
  { id: 'Sedentary', desc: 'Desk job, little or no formal exercise' },
  { id: 'Lightly Active', desc: 'Light exercise or walking 1–3 days/week' },
  { id: 'Moderately Active', desc: 'Moderate workouts 3–5 days/week' },
  { id: 'Very Active', desc: 'Hard exercise or sports 6–7 days/week' },
  { id: 'Extremely Active', desc: 'Physical job or twice-daily athletic training' },
];

const DIETARY_OPTIONS = ['Vegetarian', 'Vegan', 'Eggetarian', 'Non-Vegetarian', 'Pescatarian'];
const ALLERGY_OPTIONS = ['Dairy', 'Gluten', 'Nuts', 'Soy', 'Other'];

export default function OnboardingPage() {
  const { user, register, updateUserState } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [heightUnit, setHeightUnit] = useState('cm'); // cm | ft
  const [weightUnit, setWeightUnit] = useState('kg'); // kg | lbs
  const [ftVal, setFtVal] = useState(5);
  const [inVal, setInVal] = useState(7);

  const [form, setForm] = useState({
    full_name: user?.name || '',
    email: user?.email || '',
    password: '',
    age: user?.age || 25,
    gender: user?.gender || 'Prefer not to say',
    country: user?.country || 'India',
    profile_picture: user?.profile_picture || '',
    height_cm: user?.height_cm || 170,
    weight_kg: user?.weight_kg || 68,
    target_weight_kg: user?.target_weight_kg || 65,
    waist_cm: '',
    chest_cm: '',
    health_goal: user?.health_goal || 'Maintain Weight',
    activity_level: user?.activity_level || 'Moderately Active',
    daily_activity_minutes: user?.daily_activity_minutes || 30,
    dietary_preference: user?.dietary_preference || 'Vegetarian',
    allergies: user?.allergies || [],
    blood_sugar_tracking: user?.blood_sugar_tracking || false,
    water_goal_ml: user?.water_goal_ml || 2500,
    meal_preferences: user?.meal_preferences || '3 main meals + 1 evening snack',
    health_conditions: user?.health_conditions || '',
  });

  const handlePhotoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setForm((p) => ({ ...p, profile_picture: String(reader.result || '') }));
    reader.readAsDataURL(file);
  };

  const toggleAllergy = (item) => {
    setForm((prev) => ({
      ...prev,
      allergies: prev.allergies.includes(item)
        ? prev.allergies.filter((a) => a !== item)
        : [...prev.allergies, item],
    }));
  };

  const resolvedHeightCm =
    heightUnit === 'cm' ? Number(form.height_cm) : Math.round((Number(ftVal) * 12 + Number(inVal)) * 2.54);

  const resolvedWeightKg =
    weightUnit === 'kg' ? Number(form.weight_kg) : Math.round(Number(form.weight_kg) * 0.453592 * 10) / 10;

  const resolvedTargetKg =
    weightUnit === 'kg'
      ? Number(form.target_weight_kg)
      : Math.round(Number(form.target_weight_kg) * 0.453592 * 10) / 10;

  const validateStep = () => {
    if (step === 1) {
      if (!form.full_name.trim() || form.full_name.trim().length < 2) {
        addToast('Please enter your full name (at least 2 characters).', 'error');
        return false;
      }
      if (!user) {
        if (!form.email.includes('@')) {
          addToast('Please enter a valid email address.', 'error');
          return false;
        }
        if (!form.password || form.password.length < 6) {
          addToast('Please create a password (at least 6 characters).', 'error');
          return false;
        }
      }
      if (Number(form.age) < 10 || Number(form.age) > 120) {
        addToast('Please enter a valid age between 10 and 120.', 'error');
        return false;
      }
    }
    if (step === 2) {
      if (resolvedHeightCm < 80 || resolvedHeightCm > 260) {
        addToast('Please enter a valid height.', 'error');
        return false;
      }
      if (resolvedWeightKg < 25 || resolvedWeightKg > 350) {
        addToast('Please enter a valid current weight.', 'error');
        return false;
      }
    }
    return true;
  };

  const nextStep = () => {
    if (!validateStep()) return;
    setStep((s) => Math.min(7, s + 1));
  };

  const handleConfirmProfile = async () => {
    setSubmitting(true);
    try {
      const payload = {
        name: form.full_name.trim(),
        age: Number(form.age),
        gender: form.gender,
        country: form.country.trim(),
        profile_picture: form.profile_picture,
        height_cm: resolvedHeightCm,
        weight_kg: resolvedWeightKg,
        target_weight_kg: resolvedTargetKg,
        body_measurements: {
          waist_cm: form.waist_cm ? Number(form.waist_cm) : null,
          chest_cm: form.chest_cm ? Number(form.chest_cm) : null,
        },
        health_goal: form.health_goal,
        activity_level: form.activity_level,
        daily_activity_minutes: Number(form.daily_activity_minutes),
        dietary_preference: form.dietary_preference,
        allergies: form.allergies,
        blood_sugar_tracking: form.blood_sugar_tracking,
        water_goal_ml: Number(form.water_goal_ml),
        meal_preferences: form.meal_preferences,
        health_conditions: form.health_conditions,
        profile_completed: true,
      };

      if (user) {
        const { data } = await api.put('/api/profile', { ...payload, recalculate_targets: true });
        updateUserState(data.user, data.goals);
      } else {
        await register({
          ...payload,
          email: form.email.trim(),
          password: form.password,
        });
      }

      addToast('Profile verified & personalized nutrition targets calculated!');
      navigate('/dashboard');
    } catch (err) {
      addToast(err.response?.data?.detail || 'Could not save profile.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] px-4 py-8 text-slate-900 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-3xl space-y-6">
        {/* Top Brand + Sign In Link */}
        <div className="flex items-center justify-between">
          <Link to="/" className="font-display text-lg font-extrabold text-blue-600">
            CalorieBuddy
          </Link>
          {!user && (
            <Link to="/auth" className="text-xs font-bold text-slate-500 hover:text-blue-600">
              Already have an account? Sign In &rarr;
            </Link>
          )}
        </div>

        {/* Heading */}
        <div className="text-center">
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Let&apos;s personalize your nutrition journey.
          </h1>
          <p className="mt-1.5 text-sm text-slate-500">
            Tell us a little about yourself so we can create a nutrition plan that matches your goals.
          </p>
        </div>

        {/* Step Progress Indicator */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
          <div className="mb-2 flex items-center justify-between text-xs font-bold">
            <span className="text-blue-600">
              Step {step} of 7: {STEPS[step - 1]}
            </span>
            <span className="text-slate-400">{Math.round((step / 7) * 100)}%</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-gradient-to-r from-blue-600 to-emerald-500 transition-all duration-300"
              style={{ width: `${(step / 7) * 100}%` }}
            />
          </div>
        </div>

        {/* Step Card */}
        <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-[0_12px_40px_rgba(15,23,42,0.05)] sm:p-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -16 }}
              transition={{ duration: 0.22 }}
            >
              {/* STEP 1: PERSONAL INFORMATION */}
              {step === 1 && (
                <div className="space-y-5">
                  <h2 className="font-display text-xl font-extrabold">Step 1: Personal Information</h2>

                  <div className="flex items-center gap-4">
                    <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-blue-50 text-blue-600">
                      {form.profile_picture ? (
                        <img src={form.profile_picture} alt="Avatar" className="h-full w-full object-cover" />
                      ) : (
                        <Camera className="h-6 w-6" />
                      )}
                    </div>
                    <div>
                      <label className="cursor-pointer rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50">
                        Upload Profile Photo (Optional)
                        <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
                      </label>
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-xs font-bold text-slate-600">Full Name *</label>
                      <input
                        value={form.full_name}
                        onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                        placeholder="e.g., Aarav Sharma"
                        className="input-field"
                      />
                    </div>

                    {!user && (
                      <>
                        <div>
                          <label className="mb-1 block text-xs font-bold text-slate-600">Email Address *</label>
                          <input
                            type="email"
                            value={form.email}
                            onChange={(e) => setForm({ ...form, email: e.target.value })}
                            placeholder="you@example.com"
                            className="input-field"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-xs font-bold text-slate-600">Password *</label>
                          <input
                            type="password"
                            value={form.password}
                            onChange={(e) => setForm({ ...form, password: e.target.value })}
                            placeholder="Min 6 characters"
                            className="input-field"
                          />
                        </div>
                      </>
                    )}

                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-600">Age *</label>
                      <input
                        type="number"
                        min={10}
                        max={120}
                        value={form.age}
                        onChange={(e) => setForm({ ...form, age: e.target.value })}
                        className="input-field"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-600">Gender</label>
                      <select
                        value={form.gender}
                        onChange={(e) => setForm({ ...form, gender: e.target.value })}
                        className="input-field"
                      >
                        <option value="Prefer not to say">Prefer not to say</option>
                        <option value="Female">Female</option>
                        <option value="Male">Male</option>
                        <option value="Non-Binary">Non-Binary</option>
                      </select>
                    </div>
                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-xs font-bold text-slate-600">Country</label>
                      <input
                        value={form.country}
                        onChange={(e) => setForm({ ...form, country: e.target.value })}
                        placeholder="e.g., India, United States"
                        className="input-field"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 2: BODY INFORMATION */}
              {step === 2 && (
                <div className="space-y-5">
                  <h2 className="font-display text-xl font-extrabold">Step 2: Body Information</h2>

                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <label className="text-xs font-bold text-slate-600">Height *</label>
                      <div className="flex rounded-xl bg-slate-100 p-0.5 text-xs font-bold">
                        {['cm', 'ft'].map((u) => (
                          <button
                            key={u}
                            type="button"
                            onClick={() => setHeightUnit(u)}
                            className={`rounded-lg px-2.5 py-1 ${heightUnit === u ? 'bg-white text-blue-600 shadow-xs' : 'text-slate-500'}`}
                          >
                            {u === 'cm' ? 'cm' : 'ft / in'}
                          </button>
                        ))}
                      </div>
                    </div>
                    {heightUnit === 'cm' ? (
                      <input
                        type="number"
                        min={80}
                        max={260}
                        value={form.height_cm}
                        onChange={(e) => setForm({ ...form, height_cm: e.target.value })}
                        className="input-field"
                      />
                    ) : (
                      <div className="grid grid-cols-2 gap-3">
                        <input
                          type="number"
                          min={3}
                          max={8}
                          value={ftVal}
                          onChange={(e) => setFtVal(e.target.value)}
                          placeholder="Feet"
                          className="input-field"
                        />
                        <input
                          type="number"
                          min={0}
                          max={11}
                          value={inVal}
                          onChange={(e) => setInVal(e.target.value)}
                          placeholder="Inches"
                          className="input-field"
                        />
                      </div>
                    )}
                  </div>

                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <label className="text-xs font-bold text-slate-600">Weight *</label>
                      <div className="flex rounded-xl bg-slate-100 p-0.5 text-xs font-bold">
                        {['kg', 'lbs'].map((u) => (
                          <button
                            key={u}
                            type="button"
                            onClick={() => setWeightUnit(u)}
                            className={`rounded-lg px-2.5 py-1 ${weightUnit === u ? 'bg-white text-blue-600 shadow-xs' : 'text-slate-500'}`}
                          >
                            {u}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-[11px] font-semibold text-slate-400">
                          Current Weight ({weightUnit})
                        </label>
                        <input
                          type="number"
                          step="0.5"
                          value={form.weight_kg}
                          onChange={(e) => setForm({ ...form, weight_kg: e.target.value })}
                          className="input-field"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[11px] font-semibold text-slate-400">
                          Target Weight ({weightUnit})
                        </label>
                        <input
                          type="number"
                          step="0.5"
                          value={form.target_weight_kg}
                          onChange={(e) => setForm({ ...form, target_weight_kg: e.target.value })}
                          className="input-field"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-600">
                        Waist (cm, optional)
                      </label>
                      <input
                        type="number"
                        value={form.waist_cm}
                        onChange={(e) => setForm({ ...form, waist_cm: e.target.value })}
                        placeholder="Optional"
                        className="input-field"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-600">
                        Chest (cm, optional)
                      </label>
                      <input
                        type="number"
                        value={form.chest_cm}
                        onChange={(e) => setForm({ ...form, chest_cm: e.target.value })}
                        placeholder="Optional"
                        className="input-field"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 3: FITNESS GOALS */}
              {step === 3 && (
                <div className="space-y-4">
                  <h2 className="font-display text-xl font-extrabold">Step 3: Fitness Goals</h2>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {FITNESS_GOALS.map(({ id, desc, icon: Icon }) => {
                      const active = form.health_goal === id;
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => setForm({ ...form, health_goal: id })}
                          className={`flex items-start gap-3 rounded-2xl border p-4 text-left transition-all active:scale-[0.98] ${
                            active
                              ? 'border-blue-600 bg-blue-50/70 ring-2 ring-blue-500/20'
                              : 'border-slate-200 hover:border-blue-300'
                          }`}
                        >
                          <div className={`rounded-xl p-2.5 ${active ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600'}`}>
                            <Icon className="h-5 w-5" />
                          </div>
                          <div>
                            <p className="text-sm font-extrabold text-slate-900">{id}</p>
                            <p className="mt-0.5 text-xs text-slate-500">{desc}</p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* STEP 4: ACTIVITY LEVEL */}
              {step === 4 && (
                <div className="space-y-4">
                  <h2 className="font-display text-xl font-extrabold">Step 4: Activity Level</h2>
                  <div className="space-y-2.5">
                    {ACTIVITY_LEVELS.map((lvl) => {
                      const active = form.activity_level === lvl.id;
                      return (
                        <button
                          key={lvl.id}
                          type="button"
                          onClick={() => setForm({ ...form, activity_level: lvl.id })}
                          className={`flex w-full items-center justify-between rounded-2xl border p-4 text-left transition-all active:scale-[0.99] ${
                            active
                              ? 'border-blue-600 bg-blue-50/70 ring-2 ring-blue-500/20'
                              : 'border-slate-200 hover:border-blue-300'
                          }`}
                        >
                          <div>
                            <p className="text-sm font-extrabold text-slate-900">{lvl.id}</p>
                            <p className="text-xs text-slate-500">{lvl.desc}</p>
                          </div>
                          {active && <CheckCircle2 className="h-5 w-5 text-blue-600" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* STEP 5: DIETARY PREFERENCES */}
              {step === 5 && (
                <div className="space-y-5">
                  <h2 className="font-display text-xl font-extrabold">Step 5: Dietary Preferences</h2>
                  <div>
                    <label className="mb-2 block text-xs font-bold text-slate-600">Diet Type</label>
                    <div className="flex flex-wrap gap-2">
                      {DIETARY_OPTIONS.map((d) => (
                        <button
                          key={d}
                          type="button"
                          onClick={() => setForm({ ...form, dietary_preference: d })}
                          className={`rounded-2xl border px-4 py-2.5 text-xs font-bold transition ${
                            form.dietary_preference === d
                              ? 'border-blue-600 bg-blue-600 text-white'
                              : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-blue-300'
                          }`}
                        >
                          {d}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="mb-2 block text-xs font-bold text-slate-600">
                      Food Allergies &amp; Restrictions (Optional)
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {ALLERGY_OPTIONS.map((a) => {
                        const selected = form.allergies.includes(a);
                        return (
                          <button
                            key={a}
                            type="button"
                            onClick={() => toggleAllergy(a)}
                            className={`inline-flex items-center gap-1.5 rounded-2xl border px-4 py-2 text-xs font-bold transition ${
                              selected
                                ? 'border-emerald-600 bg-emerald-50 text-emerald-700'
                                : 'border-slate-200 text-slate-600 hover:border-slate-300'
                            }`}
                          >
                            {selected && <Check className="h-3.5 w-3.5" />}
                            {a}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 6: HEALTH PREFERENCES */}
              {step === 6 && (
                <div className="space-y-5">
                  <h2 className="font-display text-xl font-extrabold">
                    Step 6: Health Preferences (Optional)
                  </h2>

                  <label className="flex items-center justify-between rounded-2xl border border-slate-200 p-4">
                    <div>
                      <p className="text-sm font-bold text-slate-900">Enable Blood Sugar Awareness</p>
                      <p className="text-xs text-slate-500">
                        Track optional manual glucose readings alongside carbs &amp; sugar.
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={form.blood_sugar_tracking}
                      onChange={(e) => setForm({ ...form, blood_sugar_tracking: e.target.checked })}
                      className="h-5 w-5 rounded text-blue-600"
                    />
                  </label>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-600">
                        Daily Water Goal (ml)
                      </label>
                      <input
                        type="number"
                        min={500}
                        max={8000}
                        step={100}
                        value={form.water_goal_ml}
                        onChange={(e) => setForm({ ...form, water_goal_ml: e.target.value })}
                        className="input-field"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-600">
                        Meal Preferences
                      </label>
                      <input
                        value={form.meal_preferences}
                        onChange={(e) => setForm({ ...form, meal_preferences: e.target.value })}
                        placeholder="e.g., Home-cooked Indian, high protein"
                        className="input-field"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-600">
                      Health Conditions (Optional — share only if you choose)
                    </label>
                    <input
                      value={form.health_conditions}
                      onChange={(e) => setForm({ ...form, health_conditions: e.target.value })}
                      placeholder="Optional"
                      className="input-field"
                    />
                  </div>
                </div>
              )}

              {/* STEP 7: REVIEW & VERIFY PROFILE */}
              {step === 7 && (
                <div className="space-y-5">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="h-6 w-6 text-emerald-600" />
                    <h2 className="font-display text-xl font-extrabold">
                      Step 7: Review &amp; Verify Profile
                    </h2>
                  </div>

                  <div className="grid gap-3 rounded-2xl bg-slate-50 p-5 text-sm sm:grid-cols-2">
                    {[
                      ['Full Name', form.full_name],
                      ['Age & Gender', `${form.age} yrs • ${form.gender}`],
                      ['Height', `${resolvedHeightCm} cm`],
                      ['Current / Target Weight', `${resolvedWeightKg} kg → ${resolvedTargetKg} kg`],
                      ['Fitness Goal', form.health_goal],
                      ['Activity Level', form.activity_level],
                      ['Dietary Preference', form.dietary_preference],
                      ['Allergies', form.allergies.length ? form.allergies.join(', ') : 'None'],
                    ].map(([k, v]) => (
                      <div key={k} className="rounded-xl bg-white p-3 shadow-xs">
                        <p className="text-[11px] font-bold uppercase text-slate-400">{k}</p>
                        <p className="mt-0.5 font-extrabold text-slate-900">{v}</p>
                      </div>
                    ))}
                  </div>

                  <div className="flex items-start gap-2.5 rounded-2xl border border-blue-200 bg-blue-50/70 p-3.5 text-xs text-blue-900">
                    <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                    <span>
                      Upon confirmation, CalorieBuddy calculates your personalized daily calorie and macronutrient targets using the validated Mifflin-St Jeor equation. These values are estimates and can be fine-tuned anytime in your profile.
                    </span>
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>

          {/* Navigation Buttons */}
          <div className="mt-8 flex items-center justify-between border-t border-slate-100 pt-5">
            {step > 1 ? (
              <button
                type="button"
                onClick={() => setStep((s) => (step === 7 ? 1 : s - 1))}
                className="btn-secondary"
              >
                <ArrowLeft className="h-4 w-4" />
                {step === 7 ? 'EDIT DETAILS' : 'Back'}
              </button>
            ) : (
              <Link to="/welcome" className="btn-secondary">
                <ArrowLeft className="h-4 w-4" />
                Back
              </Link>
            )}

            {step < 7 ? (
              <button type="button" onClick={nextStep} className="btn-primary px-6">
                Continue
                <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleConfirmProfile}
                disabled={submitting}
                className="btn-primary bg-gradient-to-r from-blue-600 to-emerald-600 px-6"
              >
                <Sparkles className="h-4 w-4" />
                {submitting ? 'Saving Profile...' : 'CONFIRM MY PROFILE'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
