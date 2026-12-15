import { Check, AlertCircle } from 'lucide-react';

export interface StepItem {
  id: string;
  label: string;
  description?: string;
  status: 'complete' | 'current' | 'upcoming' | 'error';
}

export interface StepperProps {
  steps: StepItem[];
  className?: string;
}

export function Stepper({ steps, className = '' }: StepperProps) {
  return (
    <nav aria-label="Workflow progress" className={`w-full overflow-x-auto no-scrollbar pb-1 ${className}`}>
      <ol className="flex items-center min-w-[520px]">
        {steps.map((step, idx) => {
          const isLast = idx === steps.length - 1;
          return (
            <li
              key={step.id}
              className={`relative flex items-center ${isLast ? 'shrink-0' : 'flex-1'}`}
            >
              <div className="flex items-center gap-2.5">
                <div
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-xs font-mono font-semibold transition-colors ${
                    step.status === 'complete'
                      ? 'bg-emerald-600 border-emerald-600 text-white'
                      : step.status === 'current'
                        ? 'bg-indigo-600 border-indigo-600 text-white ring-4 ring-indigo-500/15'
                        : step.status === 'error'
                          ? 'bg-rose-600 border-rose-600 text-white ring-4 ring-rose-500/15'
                          : 'bg-surface border-line text-ink-muted'
                  }`}
                >
                  {step.status === 'complete' ? (
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : step.status === 'error' ? (
                    <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    idx + 1
                  )}
                </div>
                <div className="min-w-0">
                  <p
                    className={`text-xs font-semibold leading-tight whitespace-nowrap ${
                      step.status === 'upcoming' ? 'text-ink-muted' : 'text-ink'
                    }`}
                  >
                    {step.label}
                  </p>
                  {step.description && (
                    <p className="text-[11px] text-ink-muted whitespace-nowrap">
                      {step.description}
                    </p>
                  )}
                </div>
              </div>
              {!isLast && (
                <div
                  aria-hidden="true"
                  className={`mx-3 h-px flex-1 ${
                    step.status === 'complete' ? 'bg-emerald-500' : 'bg-line'
                  }`}
                />
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
