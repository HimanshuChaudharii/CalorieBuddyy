import { useEffect, useId, useState } from 'react';

export default function ProgressRing({
  value = 0,
  max = 100,
  size = 152,
  strokeWidth = 12,
  color = '#CEFE2C',
  trackColor = 'rgba(146, 166, 150, 0.16)',
  label,
  sublabel,
  openArc = false,
}) {
  const [mounted, setMounted] = useState(false);
  const uid = useId().replace(/:/g, '');

  useEffect(() => {
    const id = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(id);
  }, []);

  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const arcFraction = openArc ? 0.76 : 1;
  const arcLength = circumference * arcFraction;
  const pct = max > 0 ? Math.min(1, Math.max(0, value / max)) : 0;
  const filledLength = mounted ? arcLength * pct : 0;
  const rotation = openArc ? 133 : -90;

  return (
    <div
      className="relative inline-flex items-center justify-center"
      style={{ width: size, height: size }}
    >
      {/* Volumetric Ambient Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-2 rounded-full opacity-0 blur-xl transition-opacity duration-500 dark:opacity-30"
        style={{ backgroundColor: color }}
      />
      <svg
        width={size}
        height={size}
        style={{ transform: `rotate(${rotation}deg)` }}
      >
        <defs>
          <linearGradient id={`ringGrad-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={color} stopOpacity="1" />
            <stop offset="100%" stopColor={color} stopOpacity="0.72" />
          </linearGradient>
          <filter id={`ringGlow-${uid}`} x="-25%" y="-25%" width="150%" height="150%">
            <feDropShadow dx="0" dy="2" stdDeviation="3" floodColor={color} floodOpacity="0.45" />
          </filter>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="transparent"
          stroke={trackColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={`${arcLength} ${circumference}`}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="transparent"
          stroke={`url(#ringGrad-${uid})`}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={`${filledLength} ${circumference}`}
          filter={`url(#ringGlow-${uid})`}
          style={{ transition: 'stroke-dasharray 850ms cubic-bezier(0.22, 1, 0.36, 1)' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span
          className={`tabular-nums font-extrabold tracking-tight text-slate-900 dark:text-[#F0F3F0] ${
            size >= 150 ? 'text-3xl' : size >= 95 ? 'text-lg' : 'text-xs'
          }`}
        >
          {label ?? `${Math.round(pct * 100)}%`}
        </span>
        {sublabel && (
          <span className="mt-0.5 text-xs font-semibold text-slate-400 dark:text-[#92A696]">
            {sublabel}
          </span>
        )}
      </div>
    </div>
  );
}
