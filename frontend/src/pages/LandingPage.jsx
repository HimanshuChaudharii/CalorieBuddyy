import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Moon, Sun, User, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import FitnessBackground3D from '../components/FitnessBackground3D';

export default function LandingPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#F5F8FF] text-slate-900 dark:bg-[#121315] dark:text-white">
      <FitnessBackground3D />
      {/* Subtle radial glow accents matching dashboard */}
      <div className="pointer-events-none absolute -left-32 -top-32 h-96 w-96 rounded-full bg-[#FF6B2C]/15 blur-3xl" />
      <div className="pointer-events-none absolute bottom-0 right-0 h-[28rem] w-[28rem] rounded-full bg-emerald-500/10 blur-3xl" />

      {/* Top Navigation */}
      <header className="relative z-20 mx-auto flex max-w-7xl items-center justify-between px-6 py-6 sm:px-10">
        <Link to="/" className="group flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-[#FF6B2C] to-[#FF8A50] text-white shadow-lg shadow-[#FF6B2C]/30 transition-transform group-hover:scale-105">
            <svg viewBox="0 0 24 24" className="h-6 w-6 text-white" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z" />
              <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" />
            </svg>
          </div>
          <div>
            <span className="font-display block text-xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              Calorie<span className="text-[#FF6B2C]">Buddy</span>
            </span>
            <p className="text-[10px] font-semibold text-[#8E929B]">Eat Smart. Live Healthy.</p>
          </div>
        </Link>

        <div className="flex items-center gap-3">
          {user && (
            <button
              onClick={() => navigate(user.profile_completed === false ? '/onboarding' : '/dashboard')}
              className="btn-secondary text-xs"
            >
              Go to Dashboard <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            onClick={toggleTheme}
            className="flex h-11 w-11 items-center justify-center rounded-full border border-white/70 bg-white/85 text-slate-700 shadow-sm backdrop-blur-md transition-all hover:scale-105 hover:border-[#FF6B2C]/50 hover:text-[#FF6B2C] active:scale-95 dark:border-[#2A2D34] dark:bg-[#1C1E22] dark:text-white dark:hover:border-[#FF6B2C]/55"
            aria-label="Toggle theme"
            title="Toggle Dark/Light Mode"
          >
            {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </button>
          <button
            onClick={() => navigate('/auth')}
            className="flex h-11 w-11 items-center justify-center rounded-full border border-white/70 bg-white/85 text-slate-700 shadow-sm backdrop-blur-md transition-all hover:scale-105 hover:border-[#FF6B2C]/50 hover:text-[#FF6B2C] active:scale-95 dark:border-[#2A2D34] dark:bg-[#1C1E22] dark:text-white dark:hover:border-[#FF6B2C]/55"
            aria-label="Login or Account"
            title="Sign In"
          >
            <User className="h-5 w-5" />
          </button>
        </div>
      </header>

      {/* Main Split Hero */}
      <main className="relative z-10 mx-auto grid min-h-[calc(100vh-96px)] max-w-7xl items-center gap-12 px-6 pb-14 pt-4 sm:px-10 lg:grid-cols-12">
        {/* Left Content */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="space-y-7 lg:col-span-6"
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-[#FF6B2C]/30 bg-[#FF6B2C]/10 px-4 py-1.5 text-xs font-bold tracking-wide text-[#FF6B2C] backdrop-blur-md">
            <Sparkles className="h-3.5 w-3.5 text-[#FF6B2C]" />
            AI VISION NUTRITION &amp; WELLNESS
          </div>

          <h1 className="font-display text-4xl font-extrabold leading-[1.12] tracking-tight text-slate-900 dark:text-white sm:text-5xl lg:text-6xl">
            Your Health,{' '}
            <span className="my-1 inline-block rounded-2xl bg-[#FF6B2C] px-4 py-1 text-white shadow-xl shadow-[#FF6B2C]/30">
              Your Goals
            </span>
            , Your Journey.
          </h1>

          <p className="max-w-xl text-base leading-relaxed text-slate-600 dark:text-[#8E929B] sm:text-lg">
            Track your nutrition, understand your food, and build healthier habits with the power of AI.
          </p>

          <div className="space-y-3 pt-2">
            <motion.button
              whileHover={{ scale: 1.03, y: -2 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => navigate('/welcome')}
              className="btn-primary px-8 py-4 text-sm tracking-wide sm:text-base"
            >
              START FOR FREE
              <ArrowRight className="h-5 w-5" />
            </motion.button>

            <p className="text-xs font-semibold tracking-wide text-slate-500 dark:text-[#8E929B]">
              Your personal AI-powered nutrition companion.
            </p>
          </div>
        </motion.div>

        {/* Right Food Photography with Smooth Gradient Blend */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.7, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
          className="relative lg:col-span-6"
        >
          <div className="glass-card relative overflow-hidden rounded-[2rem] p-0">
            <img
              src="https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=1000&q=80"
              alt="Healthy colorful nutrition bowl"
              className="h-[380px] w-full object-cover sm:h-[480px]"
            />
            {/* Gradient Overlay blending image into background */}
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-[#121315]/75 via-transparent to-[#FF6B2C]/15" />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-36 bg-gradient-to-t from-[#121315] via-[#121315]/75 to-transparent" />

            {/* Floating Macro Bar */}
            <div className="absolute inset-x-5 bottom-5 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#2A2D34] bg-[#1C1E22]/90 px-5 py-3.5 text-white backdrop-blur-md">
              <div>
                <p className="text-[11px] font-semibold text-[#FF6B2C]">AI Vision Estimate</p>
                <p className="font-display text-xl font-extrabold text-white">420 calories</p>
              </div>
              <div className="flex gap-5 text-center text-xs">
                <div>
                  <p className="font-extrabold text-[#FF6B2C]">35g</p>
                  <p className="text-[11px] text-[#8E929B]">Protein</p>
                </div>
                <div>
                  <p className="font-extrabold text-emerald-400">25g</p>
                  <p className="text-[11px] text-[#8E929B]">Carbs</p>
                </div>
                <div>
                  <p className="font-extrabold text-amber-400">18g</p>
                  <p className="text-[11px] text-[#8E929B]">Fat</p>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </main>
    </div>
  );
}
