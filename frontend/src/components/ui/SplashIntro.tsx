import { useEffect, useState } from 'react';

type IntroPhase = 'enter' | 'orbit' | 'zoom' | 'reveal';

interface SplashIntroProps {
  onRevealSite: () => void;
  onComplete: () => void;
}

export function SplashIntro({ onRevealSite, onComplete }: SplashIntroProps) {
  const [phase, setPhase] = useState<IntroPhase>('enter');

  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      onRevealSite();
      const quickTimer = window.setTimeout(onComplete, 250);
      return () => window.clearTimeout(quickTimer);
    }

    // 1. Enter dead-center & start rotating dots
    const t1 = window.setTimeout(() => setPhase('orbit'), 60);
    // 2. Complete full zoom-in of the entire logo while keeping backdrop opaque
    const t2 = window.setTimeout(() => setPhase('zoom'), 1250);
    // 3. Only AFTER logo has completely zoomed in, reveal the website smoothly
    const t3 = window.setTimeout(() => {
      setPhase('reveal');
      onRevealSite();
    }, 2250);
    // 4. Unmount overlay cleanly once reveal finishes
    const t4 = window.setTimeout(() => {
      onComplete();
    }, 3000);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.clearTimeout(t4);
    };
  }, [onRevealSite, onComplete]);

  const handleSkip = () => {
    setPhase('reveal');
    onRevealSite();
    window.setTimeout(onComplete, 450);
  };

  const isZoomOrReveal = phase === 'zoom' || phase === 'reveal';
  const isReveal = phase === 'reveal';

  return (
    <div
      aria-hidden="true"
      onClick={handleSkip}
      className={`fixed inset-0 z-[100] flex items-center justify-center overflow-hidden bg-[#060913] select-none transition-opacity duration-[750ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
        isReveal ? 'opacity-0 pointer-events-none' : 'opacity-100 cursor-pointer'
      }`}
    >
      {/* Subtle cyber grid & ambient gradient aura */}
      <div className="pointer-events-none absolute inset-0 bg-grid-pattern opacity-35" />
      <div
        className={`pointer-events-none absolute h-[540px] w-[540px] rounded-full bg-gradient-to-tr from-indigo-600/35 via-purple-600/25 to-pink-500/25 blur-[95px] transition-all duration-1000 ${
          isReveal
            ? 'scale-[2.5] opacity-0'
            : phase === 'zoom'
              ? 'scale-[1.8] opacity-100'
              : 'scale-100 opacity-75'
        }`}
      />

      {/* Radial Hyper-Zoom Speed Streaks */}
      {phase === 'zoom' && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg, idx) => (
            <div
              key={deg}
              className="absolute flex items-start justify-center w-1 h-72 sm:h-96"
              style={{ transform: `rotate(${deg}deg)` }}
            >
              <span
                className="w-[2px] h-28 sm:h-36 rounded-full bg-gradient-to-t from-transparent via-cyan-400/80 to-indigo-300 animate-zoom-streak origin-bottom"
                style={{ animationDelay: `${idx * 35}ms` }}
              />
            </div>
          ))}
        </div>
      )}

      {/* Dead-Center Logo + Orbital Dot Rig (zooms completely in before reveal) */}
      <div
        className={`relative flex items-center justify-center w-56 h-56 sm:w-64 sm:h-64 origin-center transition-all ${
          phase === 'enter'
            ? 'scale-75 opacity-0 duration-500 ease-out'
            : phase === 'orbit'
              ? 'scale-100 opacity-100 duration-700 ease-[cubic-bezier(0.16,1,0.3,1)]'
              : phase === 'zoom'
                ? 'scale-[42] opacity-100 duration-[1000ms] ease-[cubic-bezier(0.6,0.02,0.88,0.3)]'
                : 'scale-[48] opacity-0 duration-[650ms] ease-out'
        }`}
      >
        {/* Expanding pulse rings */}
        <div className="pointer-events-none absolute inset-4 rounded-full border border-indigo-400/25 animate-splash-ring" />
        <div
          className="pointer-events-none absolute inset-4 rounded-full border border-pink-400/20 animate-splash-ring"
          style={{ animationDelay: '1.1s' }}
        />

        {/* Outer Orbital Ring with 4 Glowing Rotating Dots */}
        <div
          className={`pointer-events-none absolute inset-0 rounded-full border border-indigo-500/30 ${
            isZoomOrReveal ? 'animate-orbit-fast' : 'animate-orbit-medium'
          }`}
        >
          {/* Amber Dot (Top) */}
          <span className="absolute -top-2 left-1/2 -translate-x-1/2 h-4 w-4 rounded-full bg-amber-400 shadow-[0_0_16px_4px_rgba(245,158,11,0.75)] ring-2 ring-amber-200/70" />
          {/* Emerald Dot (Bottom) */}
          <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 h-4 w-4 rounded-full bg-emerald-400 shadow-[0_0_16px_4px_rgba(16,185,129,0.75)] ring-2 ring-emerald-200/70" />
          {/* Pink Dot (Right) */}
          <span className="absolute top-1/2 -right-1.5 -translate-y-1/2 h-3 w-3 rounded-full bg-pink-500 shadow-[0_0_14px_3px_rgba(236,72,153,0.75)]" />
          {/* Cyan Dot (Left) */}
          <span className="absolute top-1/2 -left-1.5 -translate-y-1/2 h-3 w-3 rounded-full bg-cyan-400 shadow-[0_0_14px_3px_rgba(34,211,238,0.75)]" />
        </div>

        {/* Inner Counter-Rotating Ring with Accent Dots */}
        <div className="pointer-events-none absolute inset-7 rounded-full border border-dashed border-purple-400/40 animate-orbit-reverse">
          <span className="absolute top-2.5 right-4 h-2.5 w-2.5 rounded-full bg-indigo-400 shadow-[0_0_12px_3px_rgba(129,140,248,0.85)]" />
          <span className="absolute bottom-2.5 left-4 h-2.5 w-2.5 rounded-full bg-violet-400 shadow-[0_0_12px_3px_rgba(167,139,250,0.85)]" />
        </div>

        {/* Core SkillSwap Emblem */}
        <div className="relative flex h-24 w-24 sm:h-28 sm:w-28 items-center justify-center rounded-3xl bg-gradient-to-tr from-indigo-600 via-purple-600 to-pink-500 p-[3px] shadow-[0_0_55px_-4px_rgba(99,102,241,0.8)]">
          <div className="flex h-full w-full items-center justify-center rounded-[21px] bg-slate-950">
            <svg
              viewBox="0 0 36 36"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="w-14 h-14 sm:w-16 sm:h-16 overflow-visible"
            >
              <path
                d="M7 13H25M25 13L20 8M25 13L20 18"
                stroke="url(#intro-grad-1)"
                strokeWidth="2.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M29 23H11M11 23L16 18M11 23L16 28"
                stroke="url(#intro-grad-2)"
                strokeWidth="2.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* Inner Dots Rotating Around Core */}
              <g
                className={isZoomOrReveal ? 'animate-orbit-fast' : 'animate-orbit-medium'}
                style={{ transformOrigin: '18px 18px' }}
              >
                <circle cx="29" cy="7" r="2.8" fill="#F59E0B" />
                <circle cx="7" cy="29" r="2.8" fill="#10B981" />
              </g>
              <defs>
                <linearGradient
                  id="intro-grad-1"
                  x1="7"
                  y1="13"
                  x2="25"
                  y2="13"
                  gradientUnits="userSpaceOnUse"
                >
                  <stop stopColor="#818CF8" />
                  <stop offset="1" stopColor="#F472B6" />
                </linearGradient>
                <linearGradient
                  id="intro-grad-2"
                  x1="29"
                  y1="23"
                  x2="11"
                  y2="23"
                  gradientUnits="userSpaceOnUse"
                >
                  <stop stopColor="#34D399" />
                  <stop offset="1" stopColor="#60A5FA" />
                </linearGradient>
              </defs>
            </svg>
          </div>
        </div>

        {/* Brand Wordmark anchored below emblem so transform-origin stays dead-center on emblem */}
        <div className="pointer-events-none absolute top-full pt-4 text-center whitespace-nowrap">
          <h1 className="font-sans text-3xl sm:text-4xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-indigo-400 via-purple-300 to-pink-400">
            SkillSwap
          </h1>
          <p className="mt-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.28em] text-slate-400">
            Peer Skill Economy
          </p>
        </div>
      </div>

      {/* Subtle Skip Trigger */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          handleSkip();
        }}
        className={`fixed bottom-6 right-6 rounded-full border border-slate-700/80 bg-slate-900/70 px-3.5 py-1.5 text-[11px] font-semibold text-slate-400 hover:text-white hover:border-indigo-500/50 backdrop-blur-md transition-all ${
          isZoomOrReveal ? 'opacity-0 pointer-events-none' : 'opacity-100'
        }`}
      >
        Skip Intro &rarr;
      </button>
    </div>
  );
}
