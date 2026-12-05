import { useEffect, useRef } from 'react';
import fitnessBg from '../assets/fitness-bg.png';

export default function FitnessBackground3D() {
  const layerRef = useRef(null);

  useEffect(() => {
    const handleMove = (e) => {
      if (!layerRef.current) return;
      const nx = (e.clientX / window.innerWidth - 0.5) * 14;
      const ny = (e.clientY / window.innerHeight - 0.5) * 10;
      layerRef.current.style.setProperty('--px', `${nx.toFixed(1)}px`);
      layerRef.current.style.setProperty('--py', `${ny.toFixed(1)}px`);
    };
    window.addEventListener('mousemove', handleMove, { passive: true });
    return () => window.removeEventListener('mousemove', handleMove);
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-[#FAF9F6] bg-[radial-gradient(ellipse_at_12%_18%,_rgba(255,107,44,0.10),_transparent_48%),radial-gradient(ellipse_at_88%_14%,_rgba(59,130,246,0.14),_transparent_50%)] dark:bg-[#121315] dark:bg-[radial-gradient(ellipse_at_top,_#1C1E22_0%,_#121315_70%)]"
    >
      {/* Deep Matte Charcoal (#121315) + Tangerine Orange & Electric Blue Ambient Glow */}
      <div
        ref={layerRef}
        className="h-full w-full"
        style={{
          transform: 'translate3d(var(--px, 0px), var(--py, 0px), 0)',
          transition: 'transform 220ms ease-out',
        }}
      >
        <div className="hidden h-full w-full dark:block">
          <div className="absolute -left-24 top-10 h-[420px] w-[420px] rounded-full bg-[#FF6B2C]/[0.08] blur-[130px]" />
          <div className="absolute right-0 top-1/4 h-[480px] w-[480px] rounded-full bg-[#3B82F6]/[0.07] blur-[140px]" />
          <div className="absolute bottom-0 left-1/3 h-[360px] w-[360px] rounded-full bg-[#FF6B2C]/[0.05] blur-[120px]" />
        </div>

        {/* Subtle Athletic Silhouette Watermark (visible in both Light & Dark modes) */}
        <img
          src={fitnessBg}
          alt=""
          className="absolute inset-0 h-full w-full scale-105 object-cover object-center invert opacity-[0.12] mix-blend-multiply dark:invert-0 dark:opacity-[0.16] dark:mix-blend-screen"
        />
        <div className="pointer-events-none absolute inset-0 hidden bg-[radial-gradient(circle_at_center,_transparent_20%,_#121315_85%)] dark:block" />

        {/* Subtle Dark Athletic Silhouette / Trajectory Backdrop */}
        <svg
          viewBox="0 0 1440 900"
          preserveAspectRatio="xMidYMid slice"
          className="absolute inset-0 hidden h-full w-full opacity-25 dark:block"
        >
          <defs>
            <linearGradient id="blueTrail" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#3B66F5" stopOpacity="0.05" />
              <stop offset="50%" stopColor="#3B66F5" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#60A5FA" stopOpacity="0.05" />
            </linearGradient>
          </defs>
          <path
            d="M-60 620 C 220 480, 480 740, 780 540 C 1060 350, 1260 490, 1520 340"
            fill="none"
            stroke="url(#blueTrail)"
            strokeWidth="2"
          />
          <path
            d="M-80 260 C 260 160, 560 340, 880 210 C 1160 95, 1320 220, 1520 140"
            fill="none"
            stroke="url(#blueTrail)"
            strokeWidth="1.2"
            opacity="0.6"
          />
          <g transform="translate(1140, 260) rotate(-18)" opacity="0.45">
            <ellipse cx="0" cy="0" rx="180" ry="62" fill="none" stroke="#3B66F5" strokeWidth="1.3" strokeDasharray="8 6" />
            <ellipse cx="0" cy="18" rx="145" ry="48" fill="none" stroke="#60A5FA" strokeWidth="1" opacity="0.5" />
          </g>
        </svg>
      </div>
    </div>
  );
}
