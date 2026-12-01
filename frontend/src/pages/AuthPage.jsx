import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Sparkles, ShieldCheck, Camera, Activity } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import api from '../api/client';

export default function AuthPage() {
  const [mode, setMode] = useState('login'); // login | register | forgot | reset
  const { login, register } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(false);
  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [regForm, setRegForm] = useState({
    name: '',
    email: '',
    password: '',
    age: 26,
    gender: 'Prefer not to say',
    height_cm: 170,
    weight_kg: 68,
    activity_level: 'Moderately Active',
    daily_activity_minutes: 30,
    dietary_preference: 'Vegetarian',
    health_goal: 'Maintenance',
  });

  const [forgotEmail, setForgotEmail] = useState('');
  const [devResetToken, setDevResetToken] = useState('');
  const [resetForm, setResetForm] = useState({ token: '', new_password: '' });

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await login(loginForm.email, loginForm.password);
      addToast('Welcome back to CalorieBuddy!');
      navigate('/dashboard');
    } catch (err) {
      addToast(err.response?.data?.detail || 'Invalid credentials.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await register({
        ...regForm,
        age: Number(regForm.age),
        height_cm: Number(regForm.height_cm),
        weight_kg: Number(regForm.weight_kg),
        daily_activity_minutes: Number(regForm.daily_activity_minutes),
      });
      addToast('Account created & personalized nutrition targets calculated!');
      navigate('/dashboard');
    } catch (err) {
      addToast(err.response?.data?.detail || 'Registration failed.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleForgot = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await api.post('/api/auth/forgot-password', { email: forgotEmail });
      addToast(data.message);
      if (data.dev_reset_token) {
        setDevResetToken(data.dev_reset_token);
        setResetForm((prev) => ({ ...prev, token: data.dev_reset_token }));
        setMode('reset');
      }
    } catch (err) {
      addToast(err.response?.data?.detail || 'Request failed.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await api.post('/api/auth/reset-password', resetForm);
      addToast(data.message);
      setMode('login');
    } catch (err) {
      addToast(err.response?.data?.detail || 'Could not reset password.', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f5f7f6] bg-[radial-gradient(ellipse_at_top_left,_rgba(16,185,129,0.12),_transparent_50%),radial-gradient(ellipse_at_bottom_right,_rgba(132,204,22,0.10),_transparent_50%)] px-4 py-8 dark:bg-[#0D0E12] dark:bg-[radial-gradient(ellipse_at_top,_#191C24_0%,_#0D0E12_70%)] sm:px-6 lg:px-8">
      <div className="animate-page-in mx-auto grid max-w-6xl items-center gap-10 lg:grid-cols-12">
        {/* Hero Panel */}
        <div className="space-y-6 lg:col-span-5">
          <div className="inline-flex items-center gap-2.5 rounded-full border border-emerald-200/80 bg-white/90 px-4 py-1.5 shadow-xs backdrop-blur-sm dark:border-emerald-900 dark:bg-slate-900">
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-gradient-to-br from-emerald-500 to-lime-500 text-white">
              <svg viewBox="0 0 24 24" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z" />
              </svg>
            </span>
            <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              AI-Powered Nutrition Tracker
            </span>
          </div>

          <h1 className="font-display text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-5xl">
            Eat Smarter with{' '}
            <span className="bg-gradient-to-r from-emerald-600 to-lime-600 bg-clip-text text-transparent">
              CalorieBuddy
            </span>
          </h1>
          <p className="text-base leading-relaxed text-slate-600 dark:text-slate-300">
            Snap a photo of any meal for instant AI nutrition estimates, track macros across your daily diary, monitor healthy habits, and get personalized Indian &amp; global meal guidance.
          </p>

          <div className="grid gap-3 pt-2">
            {[
              { icon: Camera, title: 'Gemini Vision Food Scan', desc: 'Upload or capture meal photos for calorie, macro & micronutrient estimates' },
              { icon: Sparkles, title: 'NutriBot AI Coach', desc: 'Personalized suggestions tailored to your diet, goals & daily diary' },
              { icon: Activity, title: 'Blood Sugar & Habit Awareness', desc: 'Track glucose logs alongside carbs, sugar, hydration & streaks' },
              { icon: ShieldCheck, title: 'Private & Personalized', desc: 'Custom BMR/TDEE targets secured per authenticated account' },
            ].map(({ icon: Icon, title, desc }) => (
              <div
                key={title}
                className="card-interactive flex items-start gap-3.5 p-3.5"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-50 to-lime-50 text-emerald-600 dark:from-emerald-950 dark:to-slate-800 dark:text-emerald-400">
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">{title}</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Auth Card */}
        <div className="glass-card p-6 sm:p-8 lg:col-span-7">
          <div className="mb-6 flex flex-wrap gap-1.5 rounded-2xl bg-slate-100 p-1.5 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setMode('login')}
              className={`flex-1 rounded-xl py-2.5 text-sm font-bold transition-all active:scale-[0.98] ${
                mode === 'login'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-emerald-400'
                  : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => setMode('register')}
              className={`flex-1 rounded-xl py-2.5 text-sm font-bold transition-all active:scale-[0.98] ${
                mode === 'register'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-emerald-400'
                  : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
              }`}
            >
              Create Account
            </button>
          </div>

          {mode === 'login' && (
            <form onSubmit={handleLogin} className="animate-pop-in space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={loginForm.email}
                  onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })}
                  placeholder="you@example.com"
                  className="input-field"
                />
              </div>
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => setMode('forgot')}
                    className="text-xs font-semibold text-emerald-600 hover:underline"
                  >
                    Forgot password?
                  </button>
                </div>
                <input
                  type="password"
                  required
                  value={loginForm.password}
                  onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                  placeholder="Enter your password"
                  className="input-field"
                />
              </div>

              <button type="submit" disabled={loading} className="btn-primary w-full py-3.5 text-base">
                {loading ? 'Signing in...' : 'Sign In'}
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          )}

          {mode === 'register' && (
            <form onSubmit={handleRegister} className="animate-pop-in grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                  Full Name
                </label>
                <input
                  required
                  value={regForm.name}
                  onChange={(e) => setRegForm({ ...regForm, name: e.target.value })}
                  placeholder="e.g., Ananya Patel"
                  className="input-field"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={regForm.email}
                  onChange={(e) => setRegForm({ ...regForm, email: e.target.value })}
                  placeholder="you@example.com"
                  className="input-field"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                  Password (min 6 chars)
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={regForm.password}
                  onChange={(e) => setRegForm({ ...regForm, password: e.target.value })}
                  placeholder="Create a strong password"
                  className="input-field"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                  Age
                </label>
                <input
                  type="number"
                  min={10}
                  max={120}
                  required
                  value={regForm.age}
                  onChange={(e) => setRegForm({ ...regForm, age: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                  Gender (Optional)
                </label>
                <select
                  value={regForm.gender}
                  onChange={(e) => setRegForm({ ...regForm, gender: e.target.value })}
                  className="input-field"
                >
                  <option value="Prefer not to say">Prefer not to say</option>
                  <option value="Female">Female</option>
                  <option value="Male">Male</option>
                  <option value="Non-Binary">Non-Binary</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                  Height (cm)
                </label>
                <input
                  type="number"
                  min={80}
                  max={260}
                  step="0.5"
                  required
                  value={regForm.height_cm}
                  onChange={(e) => setRegForm({ ...regForm, height_cm: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                  Weight (kg)
                </label>
                <input
                  type="number"
                  min={25}
                  max={350}
                  step="0.5"
                  required
                  value={regForm.weight_kg}
                  onChange={(e) => setRegForm({ ...regForm, weight_kg: e.target.value })}
                  className="input-field"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                  Activity Level
                </label>
                <select
                  value={regForm.activity_level}
                  onChange={(e) => setRegForm({ ...regForm, activity_level: e.target.value })}
                  className="input-field"
                >
                  <option value="Sedentary">Sedentary (Desk job, minimal exercise)</option>
                  <option value="Lightly Active">Lightly Active (1-3 days/wk)</option>
                  <option value="Moderately Active">Moderately Active (3-5 days/wk)</option>
                  <option value="Very Active">Very Active (6-7 days/wk)</option>
                  <option value="Extra Active">Extra Active (Athlete / physical job)</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                  Daily Activity (minutes/day)
                </label>
                <input
                  type="number"
                  min={0}
                  max={480}
                  required
                  value={regForm.daily_activity_minutes}
                  onChange={(e) => setRegForm({ ...regForm, daily_activity_minutes: e.target.value })}
                  className="input-field"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                  Dietary Preference
                </label>
                <select
                  value={regForm.dietary_preference}
                  onChange={(e) => setRegForm({ ...regForm, dietary_preference: e.target.value })}
                  className="input-field"
                >
                  <option value="Vegetarian">Vegetarian</option>
                  <option value="Vegan">Vegan</option>
                  <option value="Non-Vegetarian">Non-Vegetarian</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                  Health Goal
                </label>
                <select
                  value={regForm.health_goal}
                  onChange={(e) => setRegForm({ ...regForm, health_goal: e.target.value })}
                  className="input-field"
                >
                  <option value="Weight Loss">Weight Loss</option>
                  <option value="Maintenance">Maintenance</option>
                  <option value="Muscle Gain">Muscle Gain</option>
                  <option value="Weight Gain">Weight Gain</option>
                </select>
              </div>

              <div className="sm:col-span-2 pt-1">
                <button type="submit" disabled={loading} className="btn-primary w-full py-3.5 text-base">
                  {loading ? 'Creating your nutrition plan...' : 'Create Account & Calculate Targets'}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </form>
          )}

          {mode === 'forgot' && (
            <form onSubmit={handleForgot} className="animate-pop-in space-y-4">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">Reset Your Password</h2>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Enter your registered email address to generate a password reset token.
              </p>
              <input
                type="email"
                required
                value={forgotEmail}
                onChange={(e) => setForgotEmail(e.target.value)}
                placeholder="you@example.com"
                className="input-field"
              />
              <div className="flex gap-3">
                <button type="button" onClick={() => setMode('login')} className="btn-secondary">
                  Back to Login
                </button>
                <button type="submit" disabled={loading} className="btn-primary flex-1">
                  {loading ? 'Generating...' : 'Send Reset Token'}
                </button>
              </div>
            </form>
          )}

          {mode === 'reset' && (
            <form onSubmit={handleReset} className="animate-pop-in space-y-4">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">Set New Password</h2>
              {devResetToken && (
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-200">
                  Development mode reset token auto-filled. Enter your new password below.
                </div>
              )}
              <div>
                <label className="mb-1 block text-xs font-bold">Reset Token</label>
                <input
                  required
                  value={resetForm.token}
                  onChange={(e) => setResetForm({ ...resetForm, token: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold">New Password</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={resetForm.new_password}
                  onChange={(e) => setResetForm({ ...resetForm, new_password: e.target.value })}
                  className="input-field"
                />
              </div>
              <div className="flex gap-3">
                <button type="button" onClick={() => setMode('login')} className="btn-secondary">
                  Cancel
                </button>
                <button type="submit" disabled={loading} className="btn-primary flex-1">
                  {loading ? 'Updating...' : 'Update Password'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
