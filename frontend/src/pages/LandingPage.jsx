import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, User, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function LandingPage() {
  const navigate = useNavigate();
  const { user } = useAuth();

  return (
    <div className="relative min-h-screen overflow-hidden bg-gradient-to-br from-[#0b1120] via-[#1e1b4b] to-[#4c1d95] text-white">
      {/* Subtle radial glow accents */}
      <div className="pointer-events-none absolute -left-32 -top-32 h-96 w-96 rounded-full bg-blue-500/25 blur-3xl" />
      <div className="pointer-events-none absolute bottom-0 right-0 h-[28rem] w-[28rem] rounded-full bg-purple-500/25 blur-3xl" />

      {/* Top Navigation */}
      <header className="relative z-20 mx-auto flex max-w-7xl items-center justify-between px-6 py-6 sm:px-10">
        <Link to="/" className="flex items-center gap-3 group">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 to-purple-600 shadow-lg shadow-blue-500/30 transition-transform group-hover:scale-105">
            <svg viewBox="0 0 24 24" className="h-6 w-6 text-white" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z" />
              <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" />
            </svg>
          </div>
          <span className="font-display text-xl font-extrabold tracking-tight text-white">
            Calorie<span className="text-blue-300">Buddy</span>
          </span>
        </Link>

        <div className="flex items-center gap-3">
          {user && (
            <button
              onClick={() => navigate(user.profile_completed === false ? '/onboarding' : '/dashboard')}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-4 py-2 text-xs font-bold text-white backdrop-blur-md transition hover:bg-white/25"
            >
              Go to Dashboard <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            onClick={() => navigate('/auth')}
            className="flex h-11 w-11 items-center justify-center rounded-full border border-white/25 bg-white/10 text-white backdrop-blur-md transition-all hover:scale-105 hover:bg-white/20 active:scale-95"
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
          <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-xs font-bold tracking-wide text-blue-200 backdrop-blur-md">
            <Sparkles className="h-3.5 w-3.5 text-purple-300" />
            AI VISION NUTRITION &amp; WELLNESS
          </div>

          <h1 className="font-display text-4xl font-extrabold leading-[1.12] tracking-tight text-white sm:text-5xl lg:text-6xl">
            Your Health,{' '}
            <span className="my-1 inline-block rounded-2xl bg-white px-4 py-1 text-blue-600 shadow-xl">
              Your Goals
            </span>
            , Your Journey.
          </h1>

          <p className="max-w-xl text-base leading-relaxed text-slate-200 sm:text-lg">
            Track your nutrition, understand your food, and build healthier habits with the power of AI.
          </p>

          <div className="space-y-3 pt-2">
            <motion.button
              whileHover={{ scale: 1.03, y: -2 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => navigate('/welcome')}
              className="inline-flex items-center gap-3 rounded-full bg-white px-8 py-4 text-sm font-extrabold tracking-wide text-blue-700 shadow-[0_16px_40px_rgba(0,0,0,0.3)] transition hover:bg-blue-50 sm:text-base"
            >
              START FOR FREE
              <ArrowRight className="h-5 w-5" />
            </motion.button>

            <p className="text-xs font-semibold tracking-wide text-blue-200/90">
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
          <div className="relative overflow-hidden rounded-[2rem] border border-white/15 bg-slate-900/40 shadow-2xl">
            <img
              src="https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=1000&q=80"
              alt="Healthy colorful nutrition bowl"
              className="h-[380px] w-full object-cover sm:h-[480px]"
            />
            {/* Gradient Overlay blending image into background */}
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-[#131238]/90 via-transparent to-purple-900/20" />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-36 bg-gradient-to-t from-[#0b1120] via-[#0b1120]/70 to-transparent" />

            {/* Floating Macro Bar */}
            <div className="absolute inset-x-5 bottom-5 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/15 bg-slate-900/75 px-5 py-3.5 backdrop-blur-md">
              <div>
                <p className="text-[11px] font-semibold text-blue-200">AI Vision Estimate</p>
                <p className="font-display text-xl font-extrabold text-white">420 calories</p>
              </div>
              <div className="flex gap-5 text-center text-xs">
                <div>
                  <p className="font-extrabold text-purple-300">35g</p>
                  <p className="text-[11px] text-slate-300">Protein</p>
                </div>
                <div>
                  <p className="font-extrabold text-emerald-300">25g</p>
                  <p className="text-[11px] text-slate-300">Carbs</p>
                </div>
                <div>
                  <p className="font-extrabold text-amber-300">18g</p>
                  <p className="text-[11px] text-slate-300">Fat</p>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </main>
    </div>
  );
}
