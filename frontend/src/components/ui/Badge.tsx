import type { HTMLAttributes, ReactNode } from 'react';

export type BadgeVariant =
  | 'slate'
  | 'blue'
  | 'indigo'
  | 'purple'
  | 'amber'
  | 'emerald'
  | 'rose'
  | 'neutral';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  size?: 'sm' | 'md';
  dot?: boolean;
  icon?: ReactNode;
}

const variantStyles: Record<BadgeVariant, string> = {
  slate:
    'bg-slate-100 text-slate-700 border-slate-200/80 dark:bg-slate-800/80 dark:text-slate-300 dark:border-slate-700/80',
  blue:
    'bg-blue-50/90 text-blue-700 border-blue-200 dark:bg-blue-500/15 dark:text-blue-300 dark:border-blue-500/30',
  indigo:
    'bg-indigo-50/90 text-indigo-700 border-indigo-200 dark:bg-indigo-500/20 dark:text-indigo-300 dark:border-indigo-500/40',
  purple:
    'bg-purple-50/90 text-purple-700 border-purple-200 dark:bg-purple-500/20 dark:text-purple-300 dark:border-purple-500/40',
  amber:
    'bg-amber-50/90 text-amber-800 border-amber-200/90 dark:bg-amber-500/20 dark:text-amber-300 dark:border-amber-500/40',
  emerald:
    'bg-emerald-50/90 text-emerald-800 border-emerald-200/90 dark:bg-emerald-500/20 dark:text-emerald-300 dark:border-emerald-500/40',
  rose:
    'bg-rose-50/90 text-rose-700 border-rose-200 dark:bg-rose-500/20 dark:text-rose-300 dark:border-rose-500/40',
  neutral:
    'bg-slate-100/70 text-slate-600 border-slate-200/60 dark:bg-slate-800/60 dark:text-slate-400 dark:border-slate-700/60',
};

const dotColors: Record<BadgeVariant, string> = {
  slate: 'bg-slate-500',
  blue: 'bg-blue-500',
  indigo: 'bg-indigo-500',
  purple: 'bg-purple-500',
  amber: 'bg-amber-500',
  emerald: 'bg-emerald-500',
  rose: 'bg-rose-500',
  neutral: 'bg-slate-400',
};

export function Badge({
  variant = 'slate',
  size = 'sm',
  dot = false,
  icon,
  className = '',
  children,
  ...props
}: BadgeProps) {
  const sizeClass = size === 'sm' ? 'px-2.5 py-0.5 text-[11px] gap-1.5' : 'px-3 py-1 text-xs gap-1.5';

  return (
    <span
      className={`inline-flex items-center font-sans font-medium rounded-full border leading-tight whitespace-nowrap shadow-sm ${variantStyles[variant]} ${sizeClass} ${className}`}
      {...props}
    >
      {dot && <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${dotColors[variant]}`} />}
      {icon && <span className="shrink-0 inline-flex">{icon}</span>}
      {children}
    </span>
  );
}
