interface SkillSwapLogoProps {
  className?: string;
  size?: number;
  showText?: boolean;
  orbitSpeed?: 'slow' | 'medium' | 'fast';
}

export function SkillSwapLogo({
  className = '',
  size = 38,
  showText = false,
  orbitSpeed = 'slow',
}: SkillSwapLogoProps) {
  const orbitClass =
    orbitSpeed === 'fast'
      ? 'animate-orbit-fast'
      : orbitSpeed === 'medium'
        ? 'animate-orbit-medium'
        : 'animate-orbit-slow';

  return (
    <div className={`inline-flex items-center gap-3 group select-none ${className}`}>
      <div
        className="relative flex items-center justify-center rounded-2xl bg-gradient-to-tr from-indigo-600 via-purple-600 to-pink-500 p-0.5 shadow-lg shadow-indigo-500/25 transition-all duration-300 group-hover:scale-105 group-hover:shadow-indigo-500/40"
        style={{ width: size, height: size }}
      >
        <div className="flex h-full w-full items-center justify-center rounded-[14px] bg-slate-950 text-white dark:bg-slate-900 transition-colors">
          <svg
            viewBox="0 0 36 36"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="w-[62%] h-[62%] overflow-visible"
          >
            {/* Exchange Arrows */}
            <g
              className="transition-transform duration-500 group-hover:rotate-180"
              style={{ transformOrigin: '18px 18px' }}
            >
              <path
                d="M7 13H25M25 13L20 8M25 13L20 18"
                stroke="url(#swap-grad-1)"
                strokeWidth="2.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M29 23H11M11 23L16 18M11 23L16 28"
                stroke="url(#swap-grad-2)"
                strokeWidth="2.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>

            {/* Continuously Rotating Orbital Dots */}
            <g className={orbitClass} style={{ transformOrigin: '18px 18px' }}>
              <circle cx="29" cy="7" r="2.8" fill="#F59E0B" />
              <circle cx="7" cy="29" r="2.8" fill="#10B981" />
              <circle cx="7" cy="7" r="1.8" fill="#38BDF8" opacity="0.85" />
              <circle cx="29" cy="29" r="1.8" fill="#EC4899" opacity="0.85" />
            </g>

            <defs>
              <linearGradient
                id="swap-grad-1"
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
                id="swap-grad-2"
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
      {showText && (
        <div className="flex flex-col min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="font-sans text-xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-500 dark:from-indigo-400 dark:via-purple-300 dark:to-pink-400 leading-none">
              SkillSwap
            </span>
          </div>
          <span className="text-[10px] font-semibold text-ink-muted tracking-wider mt-1 uppercase font-mono">
            Peer Skill Ledger
          </span>
        </div>
      )}
    </div>
  );
}
