import { forwardRef, type TextareaHTMLAttributes } from 'react';

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  hint?: string;
  error?: string;
  showCount?: boolean;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { label, hint, error, showCount = false, maxLength, value, id, className = '', ...props },
  ref
) {
  const textareaId =
    id || (label ? `textarea-${label.toLowerCase().replace(/\s+/g, '-')}` : undefined);
  const currentLength = typeof value === 'string' ? value.length : 0;

  return (
    <div className="space-y-1.5">
      {(label || (showCount && maxLength)) && (
        <div className="flex items-center justify-between gap-2">
          {label ? (
            <label
              htmlFor={textareaId}
              className="block text-xs font-semibold text-ink-secondary"
            >
              {label}
              {props.required && <span className="text-rose-500 ml-0.5">*</span>}
            </label>
          ) : (
            <span />
          )}
          {showCount && maxLength !== undefined && (
            <span
              className={`text-[11px] font-mono tabular-nums ${
                currentLength > maxLength ? 'text-rose-600 font-semibold' : 'text-ink-muted'
              }`}
            >
              {currentLength} / {maxLength}
            </span>
          )}
        </div>
      )}
      <textarea
        ref={ref}
        id={textareaId}
        value={value}
        maxLength={maxLength}
        aria-invalid={Boolean(error)}
        className={`w-full rounded-xl border bg-surface/90 px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed resize-y shadow-xs ${
          error
            ? 'border-rose-400 focus:ring-rose-500/30 focus:border-rose-500'
            : 'border-line hover:border-indigo-400/50'
        } ${className}`}
        {...props}
      />
      {error ? (
        <p className="text-xs text-rose-600 dark:text-rose-400">{error}</p>
      ) : hint ? (
        <p className="text-xs text-ink-muted">{hint}</p>
      ) : null}
    </div>
  );
});
