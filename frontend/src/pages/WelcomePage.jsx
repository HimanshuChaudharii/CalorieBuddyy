import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, BarChart3, HeartHandshake, Sparkles } from 'lucide-react';
import FitnessBackground3D from '../components/FitnessBackground3D';

const FEATURE_CARDS = [
  {
    title: 'Ready for a healthier you?',
    description: 'Start tracking your meals and build healthy habits every day.',
    image: 'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fit=crop&w=800&q=80',
    badge: 'Daily Consistency',
    icon: HeartHandshake,
  },
  {
    title: 'Understand your nutrition',
    description: 'Discover the impact of your food, calories, and nutrients.',
    image: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=800&q=80',
    badge: 'Smart Analytics',
    icon: BarChart3,
  },
  {
    title: 'Make mindful eating a habit',
    description: 'Stay consistent and make smarter food choices.',
    image: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=800&q=80',
    badge: 'Balanced Bowls',
    icon: Sparkles,
  },
];

export default function WelcomePage() {
  const navigate = useNavigate();

  return (
    <div className="relative flex min-h-screen flex-col justify-between overflow-hidden bg-[#F5F8FF] px-4 py-10 text-slate-900 dark:bg-[#121315] dark:text-white sm:px-8 lg:px-12">
      <FitnessBackground3D />
      <div className="relative z-10 mx-auto w-full max-w-6xl space-y-12">
        {/* Top Center Header */}
        <motion.div
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="text-center"
        >
          <p className="text-base font-bold text-slate-500 dark:text-[#8E929B] sm:text-lg">Welcome to</p>
          <h1 className="font-display mt-1 text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-5xl">
            Calorie<span className="text-[#FF6B2C]">Buddy</span>
          </h1>
          <p className="mx-auto mt-3 max-w-xl text-sm font-medium text-slate-500 dark:text-[#8E929B]">
            Three simple pillars to transform how you understand food, energy, and daily wellness.
          </p>
        </motion.div>

        {/* Three Horizontally Aligned Feature Cards */}
        <div className="grid gap-6 md:grid-cols-3">
          {FEATURE_CARDS.map((card, idx) => {
            const Icon = card.icon;
            return (
              <motion.div
                key={card.title}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, delay: idx * 0.1 }}
                whileHover={{ y: -6 }}
                className="card-interactive group overflow-hidden p-0"
              >
                <div className="relative h-60 overflow-hidden bg-slate-100 dark:bg-[#121315]">
                  <img
                    src={card.image}
                    alt={card.title}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#121315]/70 via-transparent to-transparent" />
                  <div className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full border border-white/40 bg-white/95 px-3 py-1 text-xs font-bold text-[#FF6B2C] shadow-sm dark:border-[#2A2D34] dark:bg-[#1C1E22]/95">
                    <Icon className="h-3.5 w-3.5" />
                    {card.badge}
                  </div>
                </div>
                <div className="p-6 text-center">
                  <h2 className="font-display text-xl font-extrabold text-slate-900 dark:text-white">
                    {card.title}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-slate-500 dark:text-[#8E929B]">
                    {card.description}
                  </p>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Bottom Center Continue Button */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.35 }}
        className="relative z-10 mt-10 flex flex-col items-center gap-3"
      >
        <motion.button
          whileHover={{ scale: 1.03, y: -2 }}
          whileTap={{ scale: 0.97 }}
          onClick={() => navigate('/onboarding')}
          className="btn-primary min-w-[240px] px-10 py-4 text-sm tracking-wider"
        >
          CONTINUE
          <ArrowRight className="h-4 w-4" />
        </motion.button>
        <p className="text-xs font-medium text-slate-400 dark:text-[#8E929B]">
          Takes less than 60 seconds to personalize your plan
        </p>
      </motion.div>
    </div>
  );
}
