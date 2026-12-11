import { Star } from 'lucide-react';

export interface RatingStarsProps {
  value: number;
  max?: number;
  size?: 'sm' | 'md' | 'lg';
  interactive?: boolean;
  onChange?: (rating: number) => void;
  showValue?: boolean;
  count?: number;
}

const sizeClasses = {
  sm: 'h-3.5 w-3.5',
  md: 'h-4 w-4',
  lg: 'h-5 w-5',
};

export function RatingStars({
  value,
  max = 5,
  size = 'md',
  interactive = false,
  onChange,
  showValue = false,
  count,
}: RatingStarsProps) {
  const clamped = Math.max(0, Math.min(max, Number.isFinite(value) ? value : 0));

  if (interactive && onChange) {
    const steps = [1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5];
    return (
      <div className="space-y-2">
        <div className="flex items-center gap-1" role="radiogroup" aria-label="Rating">
          {[1, 2, 3, 4, 5].map((star) => {
            const filled = clamped >= star;
            const half = !filled && clamped >= star - 0.5;
            return (
              <button
                key={star}
                type="button"
                onClick={() => onChange(star)}
                aria-label={`Rate ${star} out of 5`}
                className="p-0.5 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 transition-transform hover:scale-110"
              >
                <Star
                  className={`${sizeClasses[size]} ${
                    filled || half
                      ? 'fill-amber-400 text-amber-400'
                      : 'text-slate-300 dark:text-slate-600'
                  }`}
                />
              </button>
            );
          })}
          <span className="ml-2 text-sm font-mono font-semibold tabular-nums text-ink">
            {clamped.toFixed(1)} / 5.0
          </span>
        </div>
        <div className="flex flex-wrap gap-1">
          {steps.map((step) => (
            <button
              key={step}
              type="button"
              onClick={() => onChange(step)}
              className={`px-2 py-0.5 rounded-md text-[11px] font-mono tabular-nums border transition-colors ${
                clamped === step
                  ? 'bg-amber-50 border-amber-300 text-amber-800 font-semibold dark:bg-amber-500/20 dark:border-amber-500/40 dark:text-amber-300'
                  : 'bg-surface border-line text-ink-muted hover:text-ink'
              }`}
            >
              {step.toFixed(1)}
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="inline-flex items-center gap-1">
      <div className="flex items-center gap-0.5" aria-label={`Rating ${clamped.toFixed(1)} out of ${max}`}>
        {Array.from({ length: max }).map((_, idx) => {
          const starNum = idx + 1;
          const filled = clamped >= starNum - 0.25;
          const partial = !filled && clamped >= starNum - 0.75;
          return (
            <Star
              key={starNum}
              className={`${sizeClasses[size]} ${
                filled
                  ? 'fill-amber-400 text-amber-400'
                  : partial
                    ? 'fill-amber-400/50 text-amber-400'
                    : 'text-slate-300 dark:text-slate-700'
              }`}
            />
          );
        })}
      </div>
      {showValue && (
        <span className="text-xs font-mono font-medium tabular-nums text-ink-secondary ml-0.5">
          {clamped > 0 ? clamped.toFixed(1) : 'New'}
          {count !== undefined && count > 0 ? (
            <span className="text-ink-muted"> ({count})</span>
          ) : null}
        </span>
      )}
    </div>
  );
}
