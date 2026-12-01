import { motion } from 'framer-motion';

export default function NutrientBar({
  label,
  value = 0,
  target = 100,
  unit = 'g',
  barColor = 'bg-emerald-500',
  badgeBg = 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300',
  isLimit = false,
}) {
  const pct = target > 0 ? Math.min(100, Math.round((value / target) * 100)) : 0;
  const exceeded = value > target;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">{label}</span>
          <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${badgeBg}`}>
            {pct}%
          </span>
        </div>
        <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
          {Math.round(value * 10) / 10} / {target} {unit}
          {isLimit && exceeded && (
            <span className="ml-1.5 text-rose-500">(Over limit)</span>
          )}
        </span>
      </div>
      <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
        <motion.div
          className={`h-full rounded-full ${
            isLimit && exceeded ? 'bg-rose-500' : barColor
          }`}
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
        />
      </div>
    </div>
  );
}
