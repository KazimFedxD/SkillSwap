import { formatProficiency } from '../../utils/format';

export interface ProficiencyMeterProps {
  level: number;
  size?: 'sm' | 'md';
  showLabel?: boolean;
}

function getProficiencyDescriptor(level: number): string {
  if (level >= 4.5) return 'Expert';
  if (level >= 3.5) return 'Advanced';
  if (level >= 2.5) return 'Intermediate';
  if (level >= 1.5) return 'Developing';
  return 'Foundational';
}

export function ProficiencyMeter({
  level,
  size = 'sm',
  showLabel = false,
}: ProficiencyMeterProps) {
  const clamped = Math.max(1, Math.min(5, Number.isFinite(level) ? level : 1));
  const barHeight = size === 'sm' ? 'h-1.5' : 'h-2';

  return (
    <div className="flex items-center gap-2">
      <div
        className="flex items-center gap-1 flex-1 min-w-[72px] max-w-[112px]"
        aria-label={`Proficiency ${formatProficiency(clamped)} out of 5.0`}
      >
        {[1, 2, 3, 4, 5].map((segment) => {
          const fill = Math.max(0, Math.min(1, clamped - (segment - 1)));
          return (
            <div
              key={segment}
              className={`flex-1 ${barHeight} rounded-full bg-line/60 overflow-hidden`}
            >
              <div
                className="h-full bg-gradient-to-r from-indigo-500 to-violet-500 rounded-full transition-all duration-300"
                style={{ width: `${Math.round(fill * 100)}%` }}
              />
            </div>
          );
        })}
      </div>
      <span className="font-mono text-xs font-semibold tabular-nums text-ink-secondary">
        {formatProficiency(clamped)}
        <span className="text-ink-muted font-normal">/5</span>
      </span>
      {showLabel && (
        <span className="text-[11px] font-medium text-ink-muted">
          &middot; {getProficiencyDescriptor(clamped)}
        </span>
      )}
    </div>
  );
}
