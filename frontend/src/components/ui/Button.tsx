import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Loader2 } from 'lucide-react';

export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'outline'
  | 'ghost'
  | 'danger'
  | 'amber'
  | 'emerald';
export type ButtonSize = 'xs' | 'sm' | 'md' | 'lg';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-indigo-600 text-[#fffaf5] hover:bg-indigo-700 border-[1.5px] border-line-strong shadow-sm hover:-translate-x-px hover:-translate-y-px hover:shadow-card active:translate-x-px active:translate-y-px active:shadow-none',
  secondary:
    'bg-subtle text-ink hover:bg-slate-200/80 dark:hover:bg-slate-800 border-[1.5px] border-line-strong/60 dark:border-line-strong',
  outline:
    'bg-surface text-ink hover:bg-subtle border-[1.5px] border-line-strong shadow-sm hover:-translate-x-px hover:-translate-y-px hover:shadow-card active:translate-x-px active:translate-y-px active:shadow-none',
  ghost:
    'bg-transparent text-ink-secondary hover:text-ink hover:bg-subtle border border-transparent',
  danger:
    'bg-rose-700 text-white hover:bg-rose-800 dark:bg-rose-600 dark:hover:bg-rose-500 border-[1.5px] border-line-strong shadow-sm hover:-translate-x-px hover:-translate-y-px hover:shadow-card active:translate-x-px active:translate-y-px active:shadow-none',
  amber:
    'bg-amber-600 text-[#fffaf5] hover:bg-amber-700 dark:bg-amber-400 dark:text-slate-950 dark:hover:bg-amber-300 font-semibold border-[1.5px] border-line-strong shadow-sm hover:-translate-x-px hover:-translate-y-px hover:shadow-card active:translate-x-px active:translate-y-px active:shadow-none',
  emerald:
    'bg-emerald-700 text-white hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 border-[1.5px] border-line-strong shadow-sm hover:-translate-x-px hover:-translate-y-px hover:shadow-card active:translate-x-px active:translate-y-px active:shadow-none',
};

const sizeClasses: Record<ButtonSize, string> = {
  xs: 'h-7 px-2.5 text-xs gap-1.5 rounded-md',
  sm: 'h-8 px-3 text-xs gap-1.5 rounded-lg',
  md: 'h-9 px-4 text-sm gap-2 rounded-lg',
  lg: 'h-11 px-5 text-sm gap-2 rounded-xl',
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = 'primary',
    size = 'md',
    isLoading = false,
    leftIcon,
    rightIcon,
    disabled,
    className = '',
    children,
    type = 'button',
    ...props
  },
  ref
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || isLoading}
      className={`inline-flex items-center justify-center font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 focus-visible:ring-offset-canvas disabled:opacity-50 disabled:pointer-events-none disabled:shadow-none disabled:translate-x-0 disabled:translate-y-0 select-none ${variantClasses[variant]} ${sizeClasses[size]} ${className}`}
      {...props}
    >
      {isLoading ? (
        <Loader2 className="h-4 w-4 animate-spin shrink-0" aria-hidden="true" />
      ) : (
        leftIcon && <span className="shrink-0 inline-flex">{leftIcon}</span>
      )}
      {children}
      {!isLoading && rightIcon && <span className="shrink-0 inline-flex">{rightIcon}</span>}
    </button>
  );
});
